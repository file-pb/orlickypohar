using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Pomocník na startu navrhuje, velitel vybírá</b> (ST10, Filip
/// 14. 12. 2026). Pomocník OCS ani trest nezapíše; jeho klepnutí je řádek
/// jeho snímku zápisu. Do výsledků se dostane jen tím, že ho velitel vezme.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class NavrhyStartuTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task<T> VeScope<T>(Func<IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider);
    }

    private sealed record Pole(
        string Serie, string Zavod, int ZavodId, int RozjizdkaId, int Joy, int Luna,
        HttpClient Pomocnik, HttpClient Rozhodci, Guid PomocnikId);

    private async Task<Pole> PoleAsync()
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var slug = $"st10-{znacka}";
        var pomocnikSub = $"pomocnik-{znacka}";
        var rozhodciSub = $"rozhodci-{znacka}";

        var (zavodId, rozjizdkaId, joy, luna, pomocnikId) = await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var serie = new Serie { Slug = slug, Nazev = "Pomocník na startu", Rok = 2027 };
            db.Serie.Add(serie);
            var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
            db.Osoby.Add(osoba);
            await db.SaveChangesAsync();

            var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
            db.Kategorie.Add(kategorie);
            var zavod = new Zavod
            {
                SerieId = serie.Id, Slug = "regata", Nazev = "Regata s pomocníkem",
                Datum = DateOnly.FromDateTime(DateTime.UtcNow), Stav = StavZavodu.Vypsany,
            };
            db.Zavody.Add(zavod);
            await db.SaveChangesAsync();

            async Task<int> LodAsync(string nazev)
            {
                var lod = new Lod { Nazev = $"{nazev} {znacka}", MajitelId = osoba.Id };
                db.Lode.Add(lod);
                await db.SaveChangesAsync();
                var p = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
                db.Prihlasky.Add(p);
                await db.SaveChangesAsync();
                db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = p.Id, Stav = StavUcasti.Potvrzena });
                await db.SaveChangesAsync();
                return p.Id;
            }

            var joy = await LodAsync("JOY");
            var luna = await LodAsync("LUNA");

            var r = new Rozjizdka
            {
                ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Planovana,
                StartV = DateTimeOffset.UtcNow.AddMinutes(3),
            };
            db.Rozjizdky.Add(r);
            await db.SaveChangesAsync();

            var poskytovatel = sp.GetRequiredService<Uzivatele>();
            var pomocnik = await poskytovatel.NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, pomocnikSub, "Honza", $"{pomocnikSub}@priklad.cz", TimeProvider.System, default);
            var rozhodci = await poskytovatel.NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, rozhodciSub, "Miloš", $"{rozhodciSub}@priklad.cz", TimeProvider.System, default);

            // Pomocník je příznak u regaty, ne role (K8).
            db.Pomocnici.Add(new Pomocnik
            {
                ZavodId = zavod.Id, UzivatelId = pomocnik.Id, OdV = DateTimeOffset.UtcNow, ZaskrtlId = rozhodci.Id,
            });
            await db.SaveChangesAsync();
            await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                serie.Id, null, $"{rozhodciSub}@priklad.cz", Role.Rozhodci, default);

            return (zavod.Id, r.Id, joy, luna, pomocnik.Id);
        });

        return new(slug, "regata", zavodId, rozjizdkaId, joy, luna,
            fixture.KlientJako(pomocnikSub), fixture.KlientJako(rozhodciSub), pomocnikId);
    }

    private static string Cesta(Pole p, string kam = "") =>
        $"/sprava/serie/{p.Serie}/zastavky/{p.Zavod}/rozjizdky/1/navrhy-startu{kam}";

    private static async Task<List<NavrhStartuDto>> SeznamAsync(HttpClient klient, Pole p)
    {
        var odpoved = await klient.GetAsync(Cesta(p));
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
        return (await odpoved.Content.ReadFromJsonAsync<List<NavrhStartuDto>>(Json))!;
    }

    /// <summary>
    /// Dnes pomocníkovi server OCS odmítne 403 a fronta v appce úkon zahodí.
    /// Návrh projde, OCS přitom nevznikne, a velitel ho vezme nebo nechá.
    /// </summary>
    [Fact]
    public async Task Pomocnik_navrhne_velitel_vezme_nebo_necha_a_pomocnik_to_vidi()
    {
        var p = await PoleAsync();
        var kdy = DateTimeOffset.UtcNow.AddSeconds(-5);

        // Zápis rovnou pomocník nesmí: OCS je velitelovo.
        var primo = await p.Pomocnik.PostAsJsonAsync(
            $"/sprava/serie/{p.Serie}/zastavky/{p.Zavod}/rozjizdky/1/predcasne-starty",
            new PredcasnyStartVstup(p.Joy, DruhPredcasnehoStartu.PresCaru, kdy, Guid.NewGuid()), Json);
        Assert.Equal(HttpStatusCode.Forbidden, primo.StatusCode);

        var presCaru = Guid.NewGuid();
        var dotek = Guid.NewGuid();
        var navrh = new NavrhStartuVstup(p.Joy, CoNaStartu.PresCaru, presCaru, kdy);
        Assert.Equal(HttpStatusCode.OK, (await p.Pomocnik.PostAsJsonAsync(Cesta(p), navrh, Json)).StatusCode);
        // Týž klíč podruhé (odpověď zapadla): nic se nezdvojí.
        Assert.Equal(HttpStatusCode.OK, (await p.Pomocnik.PostAsJsonAsync(Cesta(p), navrh, Json)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await p.Pomocnik.PostAsJsonAsync(Cesta(p),
            new NavrhStartuVstup(p.Luna, CoNaStartu.Dotek, dotek, kdy.AddSeconds(2), "startovní bóje"), Json)).StatusCode);

        // Návrh není zápis: OCS ani přes čáru nevzniklo.
        Assert.False(await VeScope(sp => sp.GetRequiredService<AppDbContext>()
            .UkonyPredcasnehoStartu.AnyAsync(u => u.RozjizdkaId == p.RozjizdkaId)));

        var veliteluv = await SeznamAsync(p.Rozhodci, p);
        Assert.Equal(2, veliteluv.Count);
        Assert.All(veliteluv, n => Assert.Equal(StavNavrhuStartu.Ceka, n.Stav));
        Assert.All(veliteluv, n => Assert.False(n.Muj));
        Assert.Equal("startovní bóje", veliteluv.Single(n => n.Klic == dotek).Prvek);

        // Pomocník převzít nesmí — rozhoduje velitel.
        Assert.Equal(HttpStatusCode.Forbidden, (await p.Pomocnik.PostAsJsonAsync(
            Cesta(p, "/prevzit"), new NavrhyStartuVyberVstup([presCaru]), Json)).StatusCode);

        // Beru pomocníka: přes čáru před startem se zapíše jako přes čáru,
        // s časem pomocníkova klepnutí a s klíčem návrhu, autorem je velitel.
        Assert.Equal(HttpStatusCode.OK, (await p.Rozhodci.PostAsJsonAsync(
            Cesta(p, "/prevzit"), new NavrhyStartuVyberVstup([presCaru]), Json)).StatusCode);
        var ukon = await VeScope(sp => sp.GetRequiredService<AppDbContext>()
            .UkonyPredcasnehoStartu.AsNoTracking().SingleAsync(u => u.RozjizdkaId == p.RozjizdkaId));
        Assert.Equal(DruhPredcasnehoStartu.PresCaru, ukon.Druh);
        Assert.Equal(presCaru, ukon.Klic);
        Assert.NotEqual(p.PomocnikId, ukon.ZapsalId);
        Assert.Equal(kdy.ToUnixTimeMilliseconds(), ukon.KdyV.ToUnixTimeMilliseconds(), 1.0);

        // Beru svůj u doteku.
        Assert.Equal(HttpStatusCode.OK, (await p.Rozhodci.PostAsJsonAsync(
            Cesta(p, "/nechat"), new NavrhyStartuVyberVstup([dotek]), Json)).StatusCode);

        // Pomocník u svých zápisů vidí, co z nich velitel vzal (ST10-5).
        var moje = await SeznamAsync(p.Pomocnik, p);
        Assert.All(moje, n => Assert.True(n.Muj));
        Assert.Equal(StavNavrhuStartu.Prevzato, moje.Single(n => n.Klic == presCaru).Stav);
        Assert.Equal(StavNavrhuStartu.Nevzato, moje.Single(n => n.Klic == dotek).Stav);
    }

    /// <summary>
    /// Po startu je „přes čáru" OCS a dotek trest 360°. A porovnání na webu
    /// má blok Start, zatímco prázdný snímek cíle k použití nenabízí.
    /// </summary>
    [Fact]
    public async Task Po_startu_se_bere_OCS_a_trest_a_porovnani_ma_blok_start()
    {
        var p = await PoleAsync();
        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var r = await db.Rozjizdky.SingleAsync(x => x.Id == p.RozjizdkaId);
            r.Stav = StavRozjizdky.Probiha;
            r.StartV = DateTimeOffset.UtcNow.AddMinutes(-2);
            await db.SaveChangesAsync();
            return 0;
        });

        var ocs = Guid.NewGuid();
        var dotek = Guid.NewGuid();
        var kdy = DateTimeOffset.UtcNow.AddSeconds(-30);
        Assert.Equal(HttpStatusCode.OK, (await p.Pomocnik.PostAsJsonAsync(Cesta(p),
            new NavrhStartuVstup(p.Joy, CoNaStartu.PresCaru, ocs, kdy), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await p.Pomocnik.PostAsJsonAsync(Cesta(p),
            new NavrhStartuVstup(p.Luna, CoNaStartu.Dotek, dotek, kdy, "C"), Json)).StatusCode);

        // Porovnání: snímek jen se startem mezi zápisy cíle není, blok Start ano.
        var porovnani = await p.Rozhodci.GetFromJsonAsync<NavrhyDto>(
            $"/sprava/serie/{p.Serie}/vysledky/{p.Zavod}/rozjizdky/1/navrhy", Json);
        Assert.Empty(porovnani!.Navrhy);
        Assert.Equal(2, porovnani.Start!.Count);

        // Použít takový snímek nejde — smazal by výsledky.
        var pouzit = await p.Rozhodci.PostAsync(
            $"/sprava/serie/{p.Serie}/vysledky/{p.Zavod}/rozjizdky/1/navrhy/{p.PomocnikId}/pouzit", null);
        Assert.NotEqual(HttpStatusCode.OK, pouzit.StatusCode);

        // Převzít zaškrtnuté (web): OCS a trest 360°.
        Assert.Equal(HttpStatusCode.OK, (await p.Rozhodci.PostAsJsonAsync(
            Cesta(p, "/prevzit"), new NavrhyStartuVyberVstup([ocs, dotek]), Json)).StatusCode);
        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var u = await db.UkonyPredcasnehoStartu.AsNoTracking().SingleAsync(x => x.RozjizdkaId == p.RozjizdkaId);
            Assert.Equal(DruhPredcasnehoStartu.Ocs, u.Druh);
            var t = await db.TrestyZaJizdy.AsNoTracking().SingleAsync(x => x.RozjizdkaId == p.RozjizdkaId);
            Assert.Equal(DruhTrestu.Otacka360, t.Druh);
            Assert.Equal(dotek, t.Klic);
            return 0;
        });

        // Opakované převzetí nic nezdvojí.
        Assert.Equal(HttpStatusCode.OK, (await p.Rozhodci.PostAsJsonAsync(
            Cesta(p, "/prevzit"), new NavrhyStartuVyberVstup([ocs, dotek]), Json)).StatusCode);
        Assert.Equal(1, await VeScope(sp => sp.GetRequiredService<AppDbContext>()
            .TrestyZaJizdy.CountAsync(x => x.RozjizdkaId == p.RozjizdkaId)));

        Assert.All(await SeznamAsync(p.Rozhodci, p), n => Assert.Equal(StavNavrhuStartu.Prevzato, n.Stav));
    }

    /// <summary>Shoda se vezme sama: velitel to viděl taky.</summary>
    [Fact]
    public async Task Shoda_se_vezme_sama()
    {
        var p = await PoleAsync();
        var kdy = DateTimeOffset.UtcNow.AddSeconds(-5);
        Assert.Equal(HttpStatusCode.OK, (await p.Pomocnik.PostAsJsonAsync(Cesta(p),
            new NavrhStartuVstup(p.Joy, CoNaStartu.PresCaru, Guid.NewGuid(), kdy), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await p.Rozhodci.PostAsJsonAsync(
            $"/sprava/serie/{p.Serie}/zastavky/{p.Zavod}/rozjizdky/1/predcasne-starty",
            new PredcasnyStartVstup(p.Joy, DruhPredcasnehoStartu.PresCaru, kdy.AddSeconds(3), Guid.NewGuid()), Json)).StatusCode);

        var n = Assert.Single(await SeznamAsync(p.Rozhodci, p));
        Assert.Equal(StavNavrhuStartu.Shoda, n.Stav);
        Assert.NotNull(n.VelitelKdyV);
    }
}
