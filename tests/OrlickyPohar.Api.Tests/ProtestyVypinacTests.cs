using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Přepínač protestů u regaty</b> (Filip, 12. 12. 2026) přes HTTP, proti
/// reálnému PostgreSQL: kdo ho smí přepnout (pořadatel té regaty, rozhodčí,
/// správce — posádka ani pořadatel jiné regaty ne) a že vypnuté protesty
/// lhůtou nedrží podpis rozjížďky.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ProtestyVypinacTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task<T> VeScope<T>(Func<IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider);
    }

    /// <summary>Ročník se dvěma regatami; „zahajeni" je ta, o kterou jde.</summary>
    private async Task RocnikAsync(string slug)
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug,
            Nazev: $"Pohár {slug}",
            Rok: 2026,
            Kategorie: [new("Race", 1)],
            Osoby: [new("novak", "Jan", "Novák")],
            Lode: [new("anicka", $"Anička {slug}", "CZE 1", "Fireball", "novak")],
            Prihlasky: [new("anicka", "Race")],
            Zavody:
            [
                new(Slug: "zahajeni", Nazev: "Zahájení", Datum: new DateOnly(2026, 4, 25), Poradi: 1,
                    Ucasti: [new("anicka", "novak", null)], Rozjizdky: []),
                new(Slug: "jina", Nazev: "Jiná", Datum: new DateOnly(2026, 5, 25), Poradi: 2,
                    Ucasti: [], Rozjizdky: []),
            ]), Json);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
    }

    /// <summary>Přihlášený účet; role na regatě (pořadatel) nebo na ročníku.</summary>
    private async Task<HttpClient> KlientAsync(string subjekt, string slug, Role? role, string zavod = "zahajeni")
    {
        var email = $"{subjekt}@priklad.cz";
        await VeScope(async sp =>
        {
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            if (role is { } r)
            {
                var db = sp.GetRequiredService<AppDbContext>();
                var z = await db.Zavody.Where(x => x.Serie!.Slug == slug && x.Slug == zavod)
                    .Select(x => new { x.Id, x.SerieId }).SingleAsync();
                await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                    z.SerieId, r == Role.Organizator ? z.Id : null, email, r, default);
            }
            return 0;
        });
        return fixture.KlientJako(subjekt);
    }

    private static string Cesta(string slug) => $"/sprava/serie/{slug}/zastavky/zahajeni/protesty";

    private Task<bool> VypnuteAsync(string slug) => VeScope(sp =>
        sp.GetRequiredService<AppDbContext>().Zavody
            .Where(z => z.Serie!.Slug == slug && z.Slug == "zahajeni")
            .Select(z => z.ProtestyVypnute).SingleAsync());

    private async Task<ZavodDetailDto> VerejneAsync(string slug) =>
        (await fixture.CreateClient().GetFromJsonAsync<ZavodDetailDto>($"/serie/{slug}/zavody/zahajeni", Json))!;

    [Theory]
    [InlineData("poradatel", Role.Organizator)]
    [InlineData("rozhodci", Role.Rozhodci)]
    [InlineData("spravce", Role.Spravce)]
    public async Task Poradatel_rozhodci_i_spravce_protesty_prepnou(string kdo, Role role)
    {
        var slug = $"prepinac-{kdo}";
        await RocnikAsync(slug);
        var klient = await KlientAsync($"prepinac-{kdo}", slug, role);

        // Výchozí stav je zapnuto, a řádek kalendáře to říká.
        Assert.False(await VypnuteAsync(slug));

        var vypni = await klient.PutAsJsonAsync(Cesta(slug), new ProtestyRegatyVstup(false), Json);
        Assert.Equal(HttpStatusCode.OK, vypni.StatusCode);
        var radek = await vypni.Content.ReadFromJsonAsync<ZastavkaRadek>(Json);
        Assert.False(radek!.ProtestyZapnute);
        Assert.True(radek.SmiProtesty);
        Assert.True(await VypnuteAsync(slug));

        // Veřejná stránka regaty to ví taky: pruh předběžných výsledků
        // pak o protestech nemluví (12. 12. 2026).
        Assert.False((await VerejneAsync(slug)).ProtestyZapnute);

        var zapni = await klient.PutAsJsonAsync(Cesta(slug), new ProtestyRegatyVstup(true), Json);
        Assert.Equal(HttpStatusCode.OK, zapni.StatusCode);
        Assert.False(await VypnuteAsync(slug));
        Assert.True((await VerejneAsync(slug)).ProtestyZapnute);
    }

    [Fact]
    public async Task Posadka_ani_poradatel_jine_regaty_neprepne()
    {
        const string slug = "prepinac-cizi";
        await RocnikAsync(slug);
        var posadka = await KlientAsync("prepinac-posadka", slug, role: null);
        var jiny = await KlientAsync("prepinac-jiny", slug, Role.Organizator, zavod: "jina");

        Assert.Equal(HttpStatusCode.Forbidden,
            (await posadka.PutAsJsonAsync(Cesta(slug), new ProtestyRegatyVstup(false), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await jiny.PutAsJsonAsync(Cesta(slug), new ProtestyRegatyVstup(false), Json)).StatusCode);
        Assert.False(await VypnuteAsync(slug));
    }

    /// <summary>
    /// Rozjížďka dojela před deseti minutami: se zapnutými protesty podpis
    /// drží lhůta, s vypnutými projde. Přehled výsledků pak lhůtu ani
    /// podání neukazuje a zápis rozhodnutí protestu se odmítne.
    /// </summary>
    [Fact]
    public async Task Vypnute_protesty_lhutou_nedrzi_podpis_a_schovaji_se_z_prehledu()
    {
        const string slug = "prepinac-lhuta";
        await RocnikAsync(slug);
        var rozhodci = await KlientAsync("prepinac-lhuta-rozhodci", slug, Role.Rozhodci);

        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var zavod = await db.Zavody.SingleAsync(z => z.Serie!.Slug == slug && z.Slug == "zahajeni");
            var ucast = await db.Ucasti.SingleAsync(u => u.ZavodId == zavod.Id);
            // Import uznává odjeté regaty sám; tahle se teprve jede.
            zavod.VysledkyUznanoV = null;
            var r = new Rozjizdka { ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Dokoncena };
            db.Rozjizdky.Add(r);
            await db.SaveChangesAsync();
            db.Vysledky.Add(new Vysledek
            {
                RozjizdkaId = r.Id, UcastId = ucast.Id, PoradiVCili = 1,
                DojezdV = DateTimeOffset.UtcNow.AddMinutes(-10),
            });
            await db.SaveChangesAsync();
            return 0;
        });

        async Task<string?> PodepisAsync() => await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var r = await db.Rozjizdky.SingleAsync(x => x.Zavod!.Serie!.Slug == slug && x.Cislo == 1);
            return await sp.GetRequiredService<VysledkySprava>()
                .PrepniStavAsync(r, StavVysledku.Schvaleno, null, spravce: false, default);
        });

        Assert.StartsWith("Protestní lhůta běží", await PodepisAsync());

        Assert.Equal(HttpStatusCode.OK,
            (await rozhodci.PutAsJsonAsync(Cesta(slug), new ProtestyRegatyVstup(false), Json)).StatusCode);

        var prehled = await rozhodci.GetFromJsonAsync<PrehledVysledkuDto>(
            $"/sprava/serie/{slug}/vysledky/zahajeni", Json);
        Assert.False(prehled!.ProtestyZapnute);
        var radek = Assert.Single(prehled.Rozjizdky);
        Assert.Null(radek.ProtestniLimit);
        Assert.False(radek.SmiZkratitLhutu);
        Assert.Empty(radek.Podani!);

        var protest = await rozhodci.PostAsJsonAsync(
            $"/sprava/serie/{slug}/vysledky/zahajeni/rozjizdky/1/protest",
            new ProtestVstup([new ProtestLodVstup(1, KodVysledku.Dsq)]), Json);
        Assert.Equal(HttpStatusCode.Conflict, protest.StatusCode);

        Assert.Null(await PodepisAsync());
    }
}
