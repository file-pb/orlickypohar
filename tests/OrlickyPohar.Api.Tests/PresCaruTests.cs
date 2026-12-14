using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Přes čáru před startem</b> (ST9, ZA6, Filip 14. 12. 2026). Rozhodčí
/// klepne loď už během procedury; kód OCS z toho nevzniká — o OCS rozhoduje
/// velitel po startu. Posádka to vidí v pruhu stavu lodi a dostane push,
/// jen ona.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PresCaruTests(PostgresFixture fixture)
{
    // 14:00 v Praze (léto), start ve 14:03 — běží pětiminutová procedura.
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 12, 0, 0, TimeSpan.Zero);

    private sealed record Pole(
        AppDbContext Db, ZastavenyCas Cas, PredcasneStartySprava Ocs, Zavod Zavod, Serie Serie,
        Rozjizdka Rozjizdka, Guid Kdo, int Prihlaska, int Jina, KlicLodi Klic);

    private async Task<Pole> PoleAsync()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var cas = new ZastavenyCas(Ted);
        var ocs = new PredcasneStartySprava(db, cas, scope.ServiceProvider.GetRequiredService<ZapisSprava>());

        var znacka = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"cara-{znacka}", Nazev = "Přes čáru", Rok = 2027 };
        db.Serie.Add(serie);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        var kdo = new Uzivatel { Id = Guid.CreateVersion7(), Zobrazovane = "Rozhodčí" };
        db.Uzivatele.Add(kdo);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Čárová regata",
            Datum = new DateOnly(2027, 5, 15), Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        async Task<(int Prihlaska, int Lod)> LodAsync(string nazev)
        {
            var lod = new Lod { Nazev = $"{nazev} {znacka}", MajitelId = osoba.Id };
            db.Lode.Add(lod);
            await db.SaveChangesAsync();
            var p = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
            db.Prihlasky.Add(p);
            await db.SaveChangesAsync();
            db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = p.Id, Stav = StavUcasti.Potvrzena });
            await db.SaveChangesAsync();
            return (p.Id, lod.Id);
        }

        var joy = await LodAsync("JOY");
        var luna = await LodAsync("LUNA");

        var r = new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Planovana, StartV = Ted.AddMinutes(3),
        };
        db.Rozjizdky.Add(r);
        var klic = new KlicLodi
        {
            LodId = joy.Lod,
            Otisk = Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N"),
            Jmeno = "Posádka JOY",
            VydalUcetId = kdo.Id,
            VydanV = Ted.AddDays(-1),
        };
        db.Klice.Add(klic);
        await db.SaveChangesAsync();

        return new(db, cas, ocs, zavod, serie, r, kdo.Id, joy.Prihlaska, luna.Prihlaska, klic);
    }

    private static PredcasnyStartVstup Vstup(int prihlaska, DruhPredcasnehoStartu druh, DateTimeOffset kdy) =>
        new(prihlaska, druh, kdy);

    private static Task<KodVysledku?> KodAsync(AppDbContext db, int rozjizdka, int prihlaska) =>
        db.Vysledky.AsNoTracking()
            .Where(v => v.RozjizdkaId == rozjizdka && v.Ucast!.PrihlaskaId == prihlaska)
            .Select(v => v.Kod).FirstOrDefaultAsync();

    [Fact]
    public async Task Pres_caru_nezapise_OCS_a_posadka_ho_vidi_cervene_do_navratu()
    {
        var p = await PoleAsync();

        var v = await p.Ocs.ZapisAsync(p.Zavod.Id, 1,
            Vstup(p.Prihlaska, DruhPredcasnehoStartu.PresCaru, Ted.AddSeconds(-10)), p.Kdo, default);
        Assert.Null(v.Chyba);
        Assert.Null(await KodAsync(p.Db, p.Rozjizdka.Id, p.Prihlaska));

        var posadka = new ZavodnikSprava(p.Db, p.Cas);
        var stav = (await posadka.DnesAsync(p.Klic, default))!.StavLodi;
        Assert.NotNull(stav);
        Assert.True(stav.Vystraha);
        Assert.StartsWith("Jste přes čáru — hrozí OCS", stav.Veta);

        // Push jen té lodi — odběr lodi, ne kanál regaty.
        var lodi = Odbery.Lod(p.Serie.Slug, p.Zavod.Slug, p.Prihlaska);
        var zprava = await p.Db.Odeslani.AsNoTracking().Where(o => o.Odber == lodi).SingleAsync();
        Assert.Contains("přes startovní čáru", zprava.Text);
        var regaty = Odbery.Zavod(p.Serie.Slug, p.Zavod.Slug);
        Assert.False(await p.Db.Odeslani.AnyAsync(o => o.Odber == regaty));

        // Vrátila se: věta se změní, výstraha zhasne a přijde druhý push.
        Assert.Null((await p.Ocs.ZapisAsync(p.Zavod.Id, 1,
            Vstup(p.Prihlaska, DruhPredcasnehoStartu.Odcineni, Ted), p.Kdo, default)).Chyba);
        stav = (await posadka.DnesAsync(p.Klic, default))!.StavLodi;
        Assert.Equal("Vrátili jste se za čáru. OCS nehrozí.", stav!.Veta);
        Assert.False(stav.Vystraha);
        Assert.Equal(2, await p.Db.Odeslani.CountAsync(o => o.Odber == lodi));
    }

    /// <summary>
    /// <b>OCS z toho server sám neudělá</b> (Filip: velitelský čas je pravda,
    /// ostatní může maximálně doporučovat). Po startu výstraha svítí dál,
    /// dokud velitel nepotvrdí OCS.
    /// </summary>
    [Fact]
    public async Task Startem_se_z_pres_caru_OCS_samo_nestane_potvrdi_ho_velitel()
    {
        var p = await PoleAsync();
        Assert.Null((await p.Ocs.ZapisAsync(p.Zavod.Id, 1,
            Vstup(p.Prihlaska, DruhPredcasnehoStartu.PresCaru, Ted), p.Kdo, default)).Chyba);

        p.Rozjizdka.Stav = StavRozjizdky.Probiha;
        await p.Db.SaveChangesAsync();
        p.Cas.Ted = Ted.AddMinutes(4);

        Assert.Null(await KodAsync(p.Db, p.Rozjizdka.Id, p.Prihlaska));
        var stav = (await new ZavodnikSprava(p.Db, p.Cas).DnesAsync(p.Klic, default))!.StavLodi;
        Assert.True(stav!.Vystraha);

        // Po startu se „přes čáru" už nezapisuje — je to OCS.
        Assert.NotNull((await p.Ocs.ZapisAsync(p.Zavod.Id, 1,
            Vstup(p.Jina, DruhPredcasnehoStartu.PresCaru, Ted.AddMinutes(4)), p.Kdo, default)).Chyba);

        Assert.Null((await p.Ocs.ZapisAsync(p.Zavod.Id, 1,
            Vstup(p.Prihlaska, DruhPredcasnehoStartu.Ocs, Ted.AddMinutes(4)), p.Kdo, default)).Chyba);
        Assert.Equal(KodVysledku.Ocs, await KodAsync(p.Db, p.Rozjizdka.Id, p.Prihlaska));
    }

    /// <summary>
    /// <b>Nový start je nová procedura</b> (ST9-5): přes čáru z procedury,
    /// která se odložila, k té nové neplatí — posádce nesvítí a odčinit
    /// není co.
    /// </summary>
    [Fact]
    public async Task Po_odkladu_stare_pres_caru_neplati()
    {
        var p = await PoleAsync();
        Assert.Null((await p.Ocs.ZapisAsync(p.Zavod.Id, 1,
            Vstup(p.Prihlaska, DruhPredcasnehoStartu.PresCaru, Ted), p.Kdo, default)).Chyba);

        p.Rozjizdka.StartV = Ted.AddMinutes(30);
        await p.Db.SaveChangesAsync();

        var stav = (await new ZavodnikSprava(p.Db, p.Cas).DnesAsync(p.Klic, default))!.StavLodi;
        Assert.Null(stav);
        Assert.NotNull((await p.Ocs.ZapisAsync(p.Zavod.Id, 1,
            Vstup(p.Prihlaska, DruhPredcasnehoStartu.Odcineni, Ted.AddMinutes(1)), p.Kdo, default)).Chyba);
    }
}
