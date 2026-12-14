using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>Stav účasti čtyřmi slovy pro kapitána (API-1, PL4).</summary>
public class MojePrihlaskyCisteTests
{
    [Theory]
    [InlineData(StavUcasti.Pozadavek, StavMojePrihlasky.Ceka)]
    [InlineData(StavUcasti.KDoplneni, StavMojePrihlasky.Vraceno)]
    [InlineData(StavUcasti.Prihlasena, StavMojePrihlasky.Schvaleno)]
    [InlineData(StavUcasti.Potvrzena, StavMojePrihlasky.Schvaleno)]
    [InlineData(StavUcasti.Nedostavila, StavMojePrihlasky.Schvaleno)]
    [InlineData(StavUcasti.Odmitnuta, StavMojePrihlasky.Neprijato)]
    [InlineData(StavUcasti.Zrusena, null)]
    [InlineData(null, null)]
    public void Slovem(StavUcasti? ucast, StavMojePrihlasky? cekam) =>
        Assert.Equal(cekam, MojePrihlasky.Slovem(ucast));
}

/// <summary>
/// <b>Moje přihlášky v ročníku</b> (API-1) přes HTTP: řádek loď × regata,
/// důvod vrácení z historie, zámek podle stavu regaty, půjčená loď a cizí
/// lodě se neukážou.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class MojePrihlaskyTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task<T> VeScope<T>(Func<AppDbContext, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    private async Task<(HttpClient Klient, Guid Id)> UcetAsync(string kdo)
    {
        var subjekt = $"{kdo}-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, kdo, $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        var id = await VeScope(db => db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync());
        return (klient, id);
    }

    [Fact]
    public async Task Radek_za_lod_a_regatu_se_stavem_duvodem_a_zamkem()
    {
        var (klient, ja) = await UcetAsync("kapitanka");
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var slug = $"moje-{znacka}";
        var dnes = DateOnly.FromDateTime(DateTime.UtcNow);

        await VeScope(async db =>
        {
            var osoba = new Osoba { Jmeno = "Jana", Prijmeni = $"M{znacka}" };
            db.Osoby.Add(osoba);
            await db.SaveChangesAsync();
            var joy = new Lod { Nazev = $"JOY {znacka}", MajitelId = osoba.Id };
            var bez = new Lod { Nazev = $"BEZ {znacka}", MajitelId = osoba.Id };
            var pujcovni = new Lod { Nazev = $"PŮJČOVNÍ {znacka}", MajitelId = osoba.Id, Pujcovni = true };
            var cizi = new Lod { Nazev = $"CIZÍ {znacka}", MajitelId = osoba.Id };
            db.Lode.AddRange(joy, bez, pujcovni, cizi);
            var serie = new Serie { Slug = slug, Nazev = "Moje", Rok = dnes.Year, Publikovano = true };
            db.Serie.Add(serie);
            await db.SaveChangesAsync();
            db.VazbyKLodim.AddRange(
                new VazbaKLodi { LodId = joy.Id, UzivatelId = ja, Role = RoleKLodi.Kapitan },
                new VazbaKLodi { LodId = bez.Id, UzivatelId = ja, Role = RoleKLodi.Kapitan });
            var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Nad7m" };
            db.Kategorie.Add(kategorie);

            Zavod Regata(string s, int dni, StavZavodu stav) => new()
            {
                SerieId = serie.Id, Slug = s, Nazev = s, Datum = dnes.AddDays(dni), Publikovano = true, Stav = stav,
            };
            var vracena = Regata("vracena", 5, StavZavodu.Vypsany);
            var schvalena = Regata("schvalena", 6, StavZavodu.Vypsany);
            var planovana = Regata("planovana", 30, StavZavodu.Planovany);
            var skryta = Regata("skryta", 7, StavZavodu.Vypsany);
            skryta.Publikovano = false;
            db.Zavody.AddRange(vracena, schvalena, planovana, skryta);

            var pJoy = new Prihlaska { SerieId = serie.Id, LodId = joy.Id, Kategorie = kategorie, Stav = StavPrihlasky.Schvalena };
            var pPujcovni = new Prihlaska { SerieId = serie.Id, LodId = pujcovni.Id, Kategorie = kategorie, Stav = StavPrihlasky.Schvalena };
            var pCizi = new Prihlaska { SerieId = serie.Id, LodId = cizi.Id, Kategorie = kategorie, Stav = StavPrihlasky.Schvalena };
            db.Prihlasky.AddRange(pJoy, pPujcovni, pCizi);
            await db.SaveChangesAsync();

            var kdy = DateTimeOffset.UtcNow.AddDays(-1);
            var uVracena = new Ucast { ZavodId = vracena.Id, PrihlaskaId = pJoy.Id, Stav = StavUcasti.KDoplneni, PodanoV = kdy };
            uVracena.Zmeny.Add(new ZmenaUcasti { Na = StavUcasti.Pozadavek, Kdy = kdy, UzivatelId = ja });
            uVracena.Zmeny.Add(new ZmenaUcasti
            {
                Ze = StavUcasti.Pozadavek, Na = StavUcasti.KDoplneni, Kdy = kdy.AddHours(2), Duvod = "doplň poznávací znak",
            });
            var uSchvalena = new Ucast { ZavodId = schvalena.Id, PrihlaskaId = pJoy.Id, Stav = StavUcasti.Prihlasena, PodanoV = kdy };
            uSchvalena.Zmeny.Add(new ZmenaUcasti { Na = StavUcasti.Prihlasena, Kdy = kdy.AddHours(3) });
            var uPujcovni = new Ucast { ZavodId = schvalena.Id, PrihlaskaId = pPujcovni.Id, Stav = StavUcasti.Pozadavek, PodanoV = kdy };
            uPujcovni.Zmeny.Add(new ZmenaUcasti { Na = StavUcasti.Pozadavek, Kdy = kdy, UzivatelId = ja });
            var uCizi = new Ucast { ZavodId = schvalena.Id, PrihlaskaId = pCizi.Id, Stav = StavUcasti.Pozadavek, PodanoV = kdy };
            var jiny = new Features.Identita.Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Jiný kapitán" };
            db.Uzivatele.Add(jiny);
            uCizi.Zmeny.Add(new ZmenaUcasti { Na = StavUcasti.Pozadavek, Kdy = kdy, UzivatelId = jiny.Id });
            db.Ucasti.AddRange(uVracena, uSchvalena, uPujcovni, uCizi);
            await db.SaveChangesAsync();
            return 0;
        });

        var odpoved = await klient.GetAsync($"/ja/serie/{slug}/prihlasky");
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
        var radky = (await odpoved.Content.ReadFromJsonAsync<List<MojePrihlaskaDto>>(Json))!;

        // 3 zveřejněné regaty × 2 moje lodě + půjčovní na „schvalena“.
        Assert.Equal(7, radky.Count);
        Assert.DoesNotContain(radky, r => r.Zavod == "skryta");
        Assert.DoesNotContain(radky, r => r.Lod.StartsWith("CIZÍ"));
        MojePrihlaskaDto Radek(string zavod, string lod) => radky.Single(r => r.Zavod == zavod && r.Lod.StartsWith(lod));

        var vracena = Radek("vracena", "JOY");
        Assert.Equal(StavMojePrihlasky.Vraceno, vracena.Stav);
        Assert.Equal("doplň poznávací znak", vracena.Duvod);
        Assert.True(vracena.SmiUpravit);
        Assert.NotNull(vracena.OdeslanoV);
        Assert.NotNull(vracena.RozhodnutoV);

        var schvalena = Radek("schvalena", "JOY");
        Assert.Equal(StavMojePrihlasky.Schvaleno, schvalena.Stav);
        Assert.Null(schvalena.Duvod);

        var pujcena = Radek("schvalena", "PŮJČOVNÍ");
        Assert.True(pujcena.Pujcena);
        Assert.Equal(StavMojePrihlasky.Ceka, pujcena.Stav);
        Assert.Null(pujcena.RozhodnutoV);

        // Nepřihlášená: plánovaná regata říká proč, loď mimo pohár taky.
        var planovana = Radek("planovana", "JOY");
        Assert.Null(planovana.Stav);
        Assert.False(planovana.SmiUpravit);
        Assert.Contains("vypsaný", planovana.ProcNejde);
        Assert.Contains("v poháru letos není", Radek("vracena", "BEZ").ProcNejde);
    }

    [Fact]
    public async Task Bez_uctu_401_a_neznamy_rocnik_404()
    {
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await fixture.CreateClient().GetAsync("/ja/serie/cokoliv/prihlasky")).StatusCode);
        var (klient, _) = await UcetAsync("nikdo");
        Assert.Equal(HttpStatusCode.NotFound, (await klient.GetAsync("/ja/serie/neexistuje-xyz/prihlasky")).StatusCode);
    }
}
