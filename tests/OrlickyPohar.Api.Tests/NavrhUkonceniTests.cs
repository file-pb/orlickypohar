using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>Pomocník konec navrhuje, velitel rozhoduje (CI5). Čistá pravidla.</summary>
public class NavrhUkonceniPravidlaTests
{
    private static readonly DateTimeOffset Start = new(2026, 12, 15, 10, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(false, false, true)]
    [InlineData(false, true, true)]
    [InlineData(true, false, false)]
    [InlineData(true, true, true)]
    public void Ukoncit_nesmi_jen_pomocnik_ktery_neveli(bool jenPomocnik, bool veli, bool smi) =>
        Assert.Equal(smi, NavrhUkonceni.SmiUkoncit(jenPomocnik, veli));

    [Fact]
    public void Navrh_plati_jen_pro_jizdu_ktera_bezi()
    {
        var navrzeno = Start.AddMinutes(40);
        Assert.True(NavrhUkonceni.Plati(navrzeno, Start, null));
        Assert.False(NavrhUkonceni.Plati(null, Start, null));
        // Zastavená časomíra, odvolaný start a nový start po návrhu.
        Assert.False(NavrhUkonceni.Plati(navrzeno, Start, navrzeno.AddMinutes(1)));
        Assert.False(NavrhUkonceni.Plati(navrzeno, null, null));
        Assert.False(NavrhUkonceni.Plati(navrzeno, navrzeno.AddMinutes(5), null));
    }
}

/// <summary>Táž pravidla přes HTTP a databázi: kdo se ptá, kdo velí a co z návrhu zbude.</summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class NavrhUkonceniTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private sealed record Pole(HttpClient Milos, HttpClient Jana, HttpClient Petr, HttpClient Cizi, string Regata)
    {
        private string Rozjizdka => $"{Regata}/rozjizdky/1";

        public Task<HttpResponseMessage> ZnameniAsync(HttpClient kdo) =>
            kdo.PostAsJsonAsync($"{Regata}/veleni/znameni", new { });

        public Task<HttpResponseMessage> KonecAsync(HttpClient kdo, bool pustit = false) =>
            kdo.PostAsJsonAsync($"{Rozjizdka}/konec", new { pustit });

        public Task<HttpResponseMessage> NavrhAsync(HttpClient kdo, UkonNavrhuUkonceni ukon) =>
            kdo.PostAsJsonAsync($"{Rozjizdka}/navrh-ukonceni", new NavrhUkonceniVstup(ukon), Json);

        public async Task<UkonceniDto> StavAsync(HttpClient kdo) =>
            (await kdo.GetFromJsonAsync<CilZTrasovaniDto>($"{Rozjizdka}/cil-z-trasovani", Json))!.Ukonceni!;
    }

    /// <summary>Miloš je rozhodčí, Jana a Petr zaškrtnutí pomocníci; první rozjížďka jede.</summary>
    private async Task<Pole> PoleAsync()
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var ted = DateTimeOffset.UtcNow;

        var serie = new Serie { Slug = $"konec-{znacka}", Nazev = "Konec", Rok = 2027 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = "regata", Nazev = "Regata",
            Datum = Api.Features.Spolecne.Praha.Den(ted), Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();
        db.Rozjizdky.Add(new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = 1, StartV = ted.AddMinutes(-30), Stav = StavRozjizdky.Probiha,
        });

        async Task<Guid> Ucet(string jmeno) => (await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
            TestoveTokeny.Vydavatel, $"{jmeno}-{znacka}", jmeno, $"{jmeno}-{znacka}@priklad.cz",
            TimeProvider.System, default)).Id;
        var milos = await Ucet("Milos");
        foreach (var jmeno in new[] { "Jana", "Petr" })
            db.Pomocnici.Add(new Pomocnik
            {
                ZavodId = zavod.Id, UzivatelId = await Ucet(jmeno), OdV = ted, ZaskrtlId = milos,
            });
        await db.SaveChangesAsync();
        await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
            serie.Id, null, $"Milos-{znacka}@priklad.cz", Role.Rozhodci, default);

        return new Pole(
            fixture.KlientJako($"Milos-{znacka}"), fixture.KlientJako($"Jana-{znacka}"),
            fixture.KlientJako($"Petr-{znacka}"), fixture.KlientJako($"Cizi-{znacka}"),
            $"/sprava/serie/konec-{znacka}/vysledky/regata");
    }

    [Fact]
    public async Task Pomocnik_navrhuje_a_velitel_ukonci()
    {
        var p = await PoleAsync();
        await p.ZnameniAsync(p.Milos);

        var odmitnuto = await p.KonecAsync(p.Jana);
        Assert.Equal(HttpStatusCode.BadRequest, odmitnuto.StatusCode);
        Assert.Contains("navrhnout", await odmitnuto.Content.ReadAsStringAsync());

        (await p.NavrhAsync(p.Jana, UkonNavrhuUkonceni.Navrhnout)).EnsureSuccessStatusCode();
        // Druhý pomocník první praporek nepřepíše a cizí ho nevezme zpátky.
        (await p.NavrhAsync(p.Petr, UkonNavrhuUkonceni.Navrhnout)).EnsureSuccessStatusCode();
        (await p.NavrhAsync(p.Petr, UkonNavrhuUkonceni.VzitZpet)).EnsureSuccessStatusCode();

        var jana = await p.StavAsync(p.Jana);
        Assert.Equal((false, "Milos", false), (jana.SmiUkoncit, jana.Rozhoduje, jana.RozhodujesTy));
        Assert.True(jana.Navrh!.Muj);
        var milos = await p.StavAsync(p.Milos);
        Assert.True(milos.RozhodujesTy);
        Assert.Equal(("Jana", false, null), (milos.Navrh!.Kdo, milos.Navrh.Muj, milos.Navrh.ZatimNe));

        (await p.KonecAsync(p.Milos)).EnsureSuccessStatusCode();
        Assert.Null((await p.StavAsync(p.Jana)).Navrh);
        // Zastavený čas pomocník nepustí a starý návrh po puštění neožije.
        Assert.Equal(HttpStatusCode.BadRequest, (await p.KonecAsync(p.Jana, pustit: true)).StatusCode);
        (await p.KonecAsync(p.Milos, pustit: true)).EnsureSuccessStatusCode();
        Assert.Null((await p.StavAsync(p.Milos)).Navrh);
    }

    [Fact]
    public async Task Jeste_ne_vidi_pomocnik_a_muze_navrhnout_znovu()
    {
        var p = await PoleAsync();
        await p.ZnameniAsync(p.Milos);
        (await p.NavrhAsync(p.Jana, UkonNavrhuUkonceni.Navrhnout)).EnsureSuccessStatusCode();

        Assert.Equal(HttpStatusCode.BadRequest, (await p.NavrhAsync(p.Petr, UkonNavrhuUkonceni.JesteNe)).StatusCode);
        (await p.NavrhAsync(p.Milos, UkonNavrhuUkonceni.JesteNe)).EnsureSuccessStatusCode();
        Assert.Equal("Milos", (await p.StavAsync(p.Jana)).Navrh!.ZatimNe);

        (await p.NavrhAsync(p.Petr, UkonNavrhuUkonceni.Navrhnout)).EnsureSuccessStatusCode();
        var navrh = (await p.StavAsync(p.Milos)).Navrh!;
        Assert.Equal(("Petr", null), (navrh.Kdo, navrh.ZatimNe));
        (await p.NavrhAsync(p.Petr, UkonNavrhuUkonceni.VzitZpet)).EnsureSuccessStatusCode();
        Assert.Null((await p.StavAsync(p.Milos)).Navrh);
    }

    /// <summary>Pomocník, který velení převzal, ukončuje sám. Kdo u vody nic nesmí, ani nenavrhne.</summary>
    [Fact]
    public async Task Pomocnik_s_velenim_ukonci_sam()
    {
        var p = await PoleAsync();
        Assert.Equal(HttpStatusCode.Forbidden, (await p.NavrhAsync(p.Cizi, UkonNavrhuUkonceni.Navrhnout)).StatusCode);

        await p.ZnameniAsync(p.Jana);
        Assert.False((await p.StavAsync(p.Jana)).SmiUkoncit);
        (await p.Jana.PostAsJsonAsync($"{p.Regata}/velitel", new { })).EnsureSuccessStatusCode();
        Assert.True((await p.StavAsync(p.Jana)).RozhodujesTy);
        (await p.KonecAsync(p.Jana)).EnsureSuccessStatusCode();
    }
}
