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
/// Záznam „kdo to udělal" (Filip 11. 12. 2026): při sporu („kdo loď
/// vyloučil?") musí být doklad — kdo, kdy, z čeho na co.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ZaznamyUkonuTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 8, 0, 0, TimeSpan.Zero);

    private record Pole(AsyncServiceScope Scope, AppDbContext Db, Serie Serie, Zavod Zavod, Rozjizdka Rozjizdka,
        int PrihlaskaId, string Lod, Uzivatel Kdo);

    private async Task<Pole> PoleAsync()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var klic = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"zaznamy-{klic}", Nazev = "Záznamy", Rok = 2027 };
        var osoba = new Osoba { Jmeno = "Kormidelník", Prijmeni = klic };
        var kdo = new Uzivatel
        {
            Id = Guid.CreateVersion7(), Zobrazovane = $"Rozhodčí {klic}", Email = $"rozhodci-{klic}@example.test", ZalozenV = Ted,
        };
        db.AddRange(serie, osoba, kdo);
        await db.SaveChangesAsync();
        var lod = new Lod { Nazev = $"Loď {klic}", MajitelId = osoba.Id };
        var kat = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr", Datum = new DateOnly(2027, 5, 15),
            Stav = StavZavodu.Vypsany, Publikovano = true,
        };
        db.AddRange(lod, kat, zavod);
        await db.SaveChangesAsync();
        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kat.Id };
        db.Add(prihlaska);
        await db.SaveChangesAsync();
        var rozjizdka = new Rozjizdka { ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Probiha, StartV = Ted };
        db.AddRange(rozjizdka, new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id });
        await db.SaveChangesAsync();
        return new Pole(scope, db, serie, zavod, rozjizdka, prihlaska.Id, lod.Nazev, kdo);
    }

    private static Task<List<ZaznamUkonu>> ZaznamyAsync(Pole p, PredmetZaznamu predmet, int id) =>
        p.Db.ZaznamyUkonu.Where(z => z.Predmet == predmet && z.PredmetId == id).OrderBy(z => z.Id).ToListAsync();

    [Fact]
    public async Task Vylouceni_lodi_kodem_ma_doklad_kdo_a_ktera_lod()
    {
        var p = await PoleAsync();
        await using var _ = p.Scope;
        var zapis = p.Scope.ServiceProvider.GetRequiredService<ZapisSprava>();

        Assert.Null((await zapis.UlozAsync(p.Rozjizdka, [new(p.PrihlaskaId, Kod: KodVysledku.Dsq)], default,
            kdo: p.Kdo.Id, revize: p.Rozjizdka.Revize)).Chyba);
        // Uložení beze změny kódu nic nepřidá.
        Assert.Null((await zapis.UlozAsync(p.Rozjizdka, [new(p.PrihlaskaId, Kod: KodVysledku.Dsq)], default,
            kdo: p.Kdo.Id, revize: p.Rozjizdka.Revize)).Chyba);

        var z = Assert.Single(await ZaznamyAsync(p, PredmetZaznamu.Rozjizdka, p.Rozjizdka.Id));
        Assert.Equal(("kod", null, "Dsq", p.Lod, p.Kdo.Id), (z.Co, z.Ze, z.Na, z.Poznamka, z.KdoId));
    }

    [Fact]
    public async Task Stav_a_publikace_regaty_maji_doklad()
    {
        var p = await PoleAsync();
        await using var _ = p.Scope;
        var kalendar = new KalendarSprava(p.Db, new ZastavenyCas(Ted));

        Assert.Null(await kalendar.PublikujAsync(p.Zavod, false, default, p.Kdo.Id));
        Assert.Null(await kalendar.PrepniStavAsync(p.Zavod, StavZavodu.Zruseny, default, p.Kdo.Id));

        var zaznamy = await ZaznamyAsync(p, PredmetZaznamu.Regata, p.Zavod.Id);
        Assert.Equal(
            [("publikace", "venku", "stazeno"), ("stav", "Vypsany", "Zruseny")],
            zaznamy.Select(z => (z.Co, z.Ze, z.Na)).ToList());
        Assert.All(zaznamy, z => Assert.Equal(p.Kdo.Id, z.KdoId));
    }

    [Fact]
    public async Task Udeleni_a_odebrani_role_maji_doklad()
    {
        var p = await PoleAsync();
        await using var _ = p.Scope;
        var sprava = p.Scope.ServiceProvider.GetRequiredService<OpravneniSprava>();

        var (stav, radek) = await sprava.UdelAsync(p.Serie.Id, null, p.Kdo.Email!, Role.Rozhodci, default, p.Kdo.Id);
        Assert.Equal(StavUdeleni.Udeleno, stav);
        Assert.Equal(StavOdebrani.Odebrano, await sprava.OdeberAsync(p.Serie.Id, radek!.Id, default, p.Kdo.Id));

        var zaznamy = await ZaznamyAsync(p, PredmetZaznamu.Rocnik, p.Serie.Id);
        Assert.Equal([(null, "Rozhodci"), ("Rozhodci", null)], zaznamy.Select(z => (z.Ze, z.Na)).ToList());
        Assert.All(zaznamy, z => Assert.Contains(p.Kdo.Email!, z.Poznamka));
    }
}
