using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Trasy;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Důvod odmítnutí trasy</b> (krok 2a posádky na regatu,
/// <c>docs/konzilium/posadka-na-regatu/ZAVER.md</c> bod 9.1).
/// <para>
/// Telefon dřív převedl každou 409 na „čeká na rozpravu“ a zkoušel posílat
/// donekonečna. Server proto ke každému odmítnutí přidává strojový
/// <c>duvod</c> — <b>se stejným HTTP statusem jako dřív</b> a bez nového
/// odmítnutí. Měří se přes HTTP, protože jde o tvar odpovědi, ne o metodu.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class OdmitnutiTrasyTests(PostgresFixture fixture)
{
    private static string Znacka() => Guid.NewGuid().ToString("N")[..10];

    private static DateOnly Dnes => Praha.Den(DateTimeOffset.UtcNow);

    private async Task<T> VeScope<T>(Func<IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider);
    }

    /// <summary>
    /// Loď s klíčem. <paramref name="datum"/> říká, kdy je loď přihlášená na
    /// regatu (<c>null</c> = nikam); <b>okno regaty se nezakládá nikdy</b>,
    /// takže založení trasy vždycky skončí 409 — měří se jen, s jakým důvodem.
    /// </summary>
    private Task<(string Klic, int LodId, int KlicId)> LodSKlicemAsync(
        DateOnly? datum, StavZavodu stav = StavZavodu.Planovany) =>
        VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var znacka = Znacka();
            var kapitan = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Kapitán {znacka}" };
            var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
            db.Uzivatele.Add(kapitan);
            db.Osoby.Add(osoba);
            await db.SaveChangesAsync();

            var lod = new Lod { Nazev = $"ODMIT {znacka}", MajitelId = osoba.Id };
            db.Lode.Add(lod);
            await db.SaveChangesAsync();

            if (datum is { } den)
            {
                var serie = new Serie { Slug = $"odmitnuti-{znacka}", Nazev = "Odmítnutí", Rok = den.Year };
                db.Serie.Add(serie);
                await db.SaveChangesAsync();

                var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
                db.Kategorie.Add(kategorie);
                var zavod = new Zavod
                {
                    SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Regata", Datum = den, Stav = stav,
                };
                db.Zavody.Add(zavod);
                await db.SaveChangesAsync();

                var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
                db.Prihlasky.Add(prihlaska);
                await db.SaveChangesAsync();
                db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id });
                await db.SaveChangesAsync();
            }

            var klice = new KliceSprava(db, TimeProvider.System);
            var pozvanka = await klice.PozviAsync(lod.Id, kapitan.Id, "Tonda", default);
            var uplatneni = (await klice.UplatniAsync(pozvanka.Kod, default))!;
            var id = await db.Klice.Where(k => k.LodId == lod.Id).Select(k => k.Id).SingleAsync();
            return (uplatneni.Klic, lod.Id, id);
        });

    private HttpClient SKlicem(string? klic)
    {
        var c = fixture.CreateClient();
        if (klic is not null) c.DefaultRequestHeaders.Add(KliceSprava.Hlavicka, klic);
        return c;
    }

    private static object Zalozeni(string lokalniId) => new
    {
        lokalniId,
        lod = "ODMIT",
        regata = (string?)null,
        zdroj = "Gps",
        zacatek = DateTimeOffset.UtcNow,
    };

    private static async Task<ChybaTrasy> ChybaAsync(HttpResponseMessage odpoved, HttpStatusCode cekany)
    {
        Assert.Equal(cekany, odpoved.StatusCode);
        var chyba = await odpoved.Content.ReadFromJsonAsync<ChybaTrasy>();
        Assert.NotNull(chyba);
        Assert.False(string.IsNullOrWhiteSpace(chyba!.Error));
        return chyba;
    }

    [Fact]
    public async Task Chybejici_i_neznamy_klic_je_401_klic_neplatny()
    {
        var bez = await SKlicem(null).PostAsJsonAsync("/trasy", Zalozeni("x"));
        Assert.Equal(DuvodOdmitnutiTrasy.KlicNeplatny, (await ChybaAsync(bez, HttpStatusCode.Unauthorized)).Duvod);

        var neznamy = await SKlicem($"neznamy-{Znacka()}").PostAsJsonAsync("/trasy/x/body", Array.Empty<object>());
        Assert.Equal(DuvodOdmitnutiTrasy.KlicNeplatny, (await ChybaAsync(neznamy, HttpStatusCode.Unauthorized)).Duvod);
    }

    /// <summary>
    /// <b>Odebraný klíč vypadá jako neznámý</b> — z odpovědi se nedá vyčíst,
    /// který klíč kdy existoval. Odepnutý se pozná, protože to se jeho
    /// držitel dozví i z <c>GET /klice/sledovani</c>.
    /// </summary>
    [Fact]
    public async Task Odebrany_je_klic_neplatny_odepnuty_vysilani_vypnute()
    {
        var (odebrany, lodA, klicA) = await LodSKlicemAsync(Dnes);
        var (odepnuty, lodB, klicB) = await LodSKlicemAsync(Dnes);
        await VeScope(async sp =>
        {
            var klice = new KliceSprava(sp.GetRequiredService<AppDbContext>(), TimeProvider.System);
            Assert.True(await klice.OdeberAsync(lodA, klicA, default));
            Assert.True(await klice.SledujAsync(lodB, klicB, false, default));
            return 0;
        });

        foreach (var cesta in new[] { "/trasy", "/trasy/x/body", "/trasy/x/dokonceno" })
        {
            object telo = cesta == "/trasy" ? Zalozeni("x") : cesta.EndsWith("body") ? Array.Empty<object>() : new { };

            var a = await SKlicem(odebrany).PostAsJsonAsync(cesta, telo);
            Assert.Equal(DuvodOdmitnutiTrasy.KlicNeplatny, (await ChybaAsync(a, HttpStatusCode.Unauthorized)).Duvod);

            var b = await SKlicem(odepnuty).PostAsJsonAsync(cesta, telo);
            Assert.Equal(DuvodOdmitnutiTrasy.VysilaniVypnute, (await ChybaAsync(b, HttpStatusCode.Unauthorized)).Duvod);
        }

        var vypis = await SKlicem(odepnuty).GetAsync("/trasy");
        Assert.Equal(DuvodOdmitnutiTrasy.VysilaniVypnute, (await ChybaAsync(vypis, HttpStatusCode.Unauthorized)).Duvod);
    }

    /// <summary>Loď dnes jede, jen okno ještě neběží: čeká na rozpravu, telefon zkouší dál.</summary>
    [Fact]
    public async Task Prihlasena_dnes_bez_okna_je_409_mimo_okno()
    {
        var (klic, _, _) = await LodSKlicemAsync(Dnes);

        var odpoved = await SKlicem(klic).PostAsJsonAsync("/trasy", Zalozeni($"t-{Znacka()}"));

        var chyba = await ChybaAsync(odpoved, HttpStatusCode.Conflict);
        Assert.Equal(DuvodOdmitnutiTrasy.MimoOkno, chyba.Duvod);
        // Věta zůstává, jak byla — starší appka čte jen `error`.
        Assert.Equal(TrasySprava.MimoOkno, chyba.Error);
    }

    [Fact]
    public async Task Lod_bez_dnesni_regaty_je_409_lod_dnes_nejede()
    {
        var (jindy, _, _) = await LodSKlicemAsync(Dnes.AddDays(30));
        var (nikam, _, _) = await LodSKlicemAsync(null);
        var (zrusena, _, _) = await LodSKlicemAsync(Dnes, StavZavodu.Zruseny);

        foreach (var klic in new[] { jindy, nikam, zrusena })
        {
            var odpoved = await SKlicem(klic).PostAsJsonAsync("/trasy", Zalozeni($"t-{Znacka()}"));
            Assert.Equal(DuvodOdmitnutiTrasy.LodDnesNejede, (await ChybaAsync(odpoved, HttpStatusCode.Conflict)).Duvod);
        }
    }

    [Fact]
    public async Task Davka_do_nezalozene_trasy_je_404_trasa_neznama()
    {
        var (klic, _, _) = await LodSKlicemAsync(Dnes);

        var body = await SKlicem(klic).PostAsJsonAsync($"/trasy/t-{Znacka()}/body", Array.Empty<object>());
        Assert.Equal(DuvodOdmitnutiTrasy.TrasaNeznama, (await ChybaAsync(body, HttpStatusCode.NotFound)).Duvod);

        var hotovo = await SKlicem(klic).PostAsJsonAsync($"/trasy/t-{Znacka()}/dokonceno", new { });
        Assert.Equal(DuvodOdmitnutiTrasy.TrasaNeznama, (await ChybaAsync(hotovo, HttpStatusCode.NotFound)).Duvod);
    }
}
