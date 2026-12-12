using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Denní úklidy počítají den a rok podle Prahy, ne podle UTC</b>
/// (12. 12. 2026, navazuje na <see cref="DnesniRegataPulnocTests"/>).
/// <para>
/// Řádky leží kolem pražské půlnoci: 23:30 a 00:30 místního času, v zimě
/// (+1) i v létě (+2). Úklid kontaktů má hranici na Nový rok, a ten je
/// vždycky v zimním čase — letní řádek u něj nedává smysl.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class UklidyPulnocTests(PostgresFixture fixture)
{
    /// <summary>Loď přihlášená na regatu; vrací účast a osobu majitele.</summary>
    private static async Task<(Zavod Zavod, Ucast Ucast, Osoba Osoba)> RegataAsync(
        AppDbContext db, DateOnly datum, DateOnly? datumKonce = null)
    {
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        var serie = new Serie { Slug = $"uklid-{znacka}", Nazev = "Úklid", Rok = datum.Year };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var lod = new Lod { Nazev = $"UKLID {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Regata úklidu",
            Datum = datum, DatumKonce = datumKonce, Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        var ucast = new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id, Stav = StavUcasti.Potvrzena };
        db.Ucasti.Add(ucast);
        await db.SaveChangesAsync();
        return (zavod, ucast, osoba);
    }

    // ---- úklid kontaktů: Nový rok podle Prahy ------------------------------------

    /// <summary>
    /// Okamžik úklidu v UTC a jestli kontakty z roku 2026 (historie osoby
    /// i kopie na přihlášce zářijové regaty) zmizí. Drží se do konce
    /// roku 2027, takže mizí v pražskou půlnoc na 1. 1. 2028.
    /// </summary>
    public static TheoryData<string, bool> Silvestr => new()
    {
        // 23:30 v Praze na Silvestra 2027: ještě se drží.
        { "2027-12-31T22:30:00Z", false },
        // 00:30 v Praze 1. 1. 2028: pryč. Dřív se rok bral z UTC (pořád
        // 2027) a mazalo se až o hodinu později.
        { "2027-12-31T23:30:00Z", true },
        // 00:30 UTC (01:30 v Praze): pryč tak i tak.
        { "2028-01-01T00:30:00Z", true },
    };

    [Theory]
    [MemberData(nameof(Silvestr))]
    public async Task Uklid_kontaktu_bere_prazsky_novy_rok(string ted, bool smazano)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var (_, ucast, osoba) = await RegataAsync(db, new DateOnly(2026, 9, 5));
        ucast.KontaktEmail = $"kapitan-{osoba.Prijmeni}@example.cz";
        var kontakt = new KontaktOsoby
        {
            OsobaId = osoba.Id, Email = ucast.KontaktEmail,
            ZadanoV = new DateTimeOffset(2026, 9, 1, 10, 0, 0, TimeSpan.Zero), UcastId = ucast.Id,
        };
        db.Add(kontakt);
        await db.SaveChangesAsync();

        await UklidKontaktu.UklidAsync(db, DateTimeOffset.Parse(ted), default);

        db.ChangeTracker.Clear();
        Assert.Equal(!smazano, await db.Set<KontaktOsoby>().AnyAsync(k => k.Id == kontakt.Id));
        Assert.Equal(!smazano, await db.Ucasti.AnyAsync(u => u.Id == ucast.Id && u.KontaktEmail != null));
    }

    /// <summary>
    /// Kontakt zadaný 31. 12. 2026 ve 23:30 UTC je v Praze 1. 1. 2027
    /// v 00:30 — patří do roku 2027 a drží se celý rok 2028. Dřív byla mez
    /// půlnoc v UTC a 1. 1. 2028 by zmizel o rok dřív.
    /// </summary>
    [Fact]
    public async Task Kontakt_z_prazske_novorocni_noci_patri_do_noveho_roku()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var (_, ucast, osoba) = await RegataAsync(db, new DateOnly(2027, 5, 1));
        var kontakt = new KontaktOsoby
        {
            OsobaId = osoba.Id, Email = $"novorocni-{osoba.Prijmeni}@example.cz",
            ZadanoV = new DateTimeOffset(2026, 12, 31, 23, 30, 0, TimeSpan.Zero), UcastId = ucast.Id,
        };
        db.Add(kontakt);
        await db.SaveChangesAsync();

        await UklidKontaktu.UklidAsync(db, new DateTimeOffset(2028, 1, 1, 12, 0, 0, TimeSpan.Zero), default);

        db.ChangeTracker.Clear();
        Assert.True(await db.Set<KontaktOsoby>().AnyAsync(k => k.Id == kontakt.Id));
    }

    // ---- uzavření regat: dva dny po pražské půlnoci -------------------------------

    /// <summary>
    /// Okamžik v UTC, regata (od–do) a jestli ji automat zavře. Lhůta jsou
    /// dva dny od pražské půlnoci po posledním vypsaném dni, takže regata
    /// ze čtvrtka se zavírá v neděli v 00:00 v Praze.
    /// </summary>
    public static TheoryData<string, string, string?, bool> Lhuty => new()
    {
        // Zima (+1), regata 14. 1. 2027: 23:30 v Praze 16. 1. ještě ne…
        { "2027-01-16T22:30:00Z", "2027-01-14", null, false },
        // …00:30 v Praze 17. 1. už ano…
        { "2027-01-16T23:30:00Z", "2027-01-14", null, true },
        // …a 00:30 UTC taky.
        { "2027-01-17T00:30:00Z", "2027-01-14", null, true },
        // Léto (+2), regata 8. 7. 2027: 23:30 v Praze 10. 7. ještě ne…
        { "2027-07-10T21:30:00Z", "2027-07-08", null, false },
        // …00:30 v Praze 11. 7. ano — v UTC je teprve 10. 7. 22:30.
        { "2027-07-10T22:30:00Z", "2027-07-08", null, true },
        // 23:30 UTC (01:30 v Praze) a 00:30 UTC: ano.
        { "2027-07-10T23:30:00Z", "2027-07-08", null, true },
        { "2027-07-11T00:30:00Z", "2027-07-08", null, true },
        // Dvoudenní v létě: lhůta jde od druhého dne, 7.–8. 7. tedy stejně.
        { "2027-07-10T21:30:00Z", "2027-07-07", "2027-07-08", false },
        { "2027-07-10T22:30:00Z", "2027-07-07", "2027-07-08", true },
    };

    [Theory]
    [MemberData(nameof(Lhuty))]
    public async Task Uzavreni_regaty_bere_prazsky_den(string ted, string od, string? doDne, bool zavre)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var (zavod, ucast, _) = await RegataAsync(
            db, DateOnly.Parse(od), doDne is null ? null : DateOnly.Parse(doDne));
        var r = new Rozjizdka { ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Dokoncena };
        db.Rozjizdky.Add(r);
        await db.SaveChangesAsync();
        db.Vysledky.Add(new Vysledek { RozjizdkaId = r.Id, UcastId = ucast.Id, PoradiVCili = 1 });
        await db.SaveChangesAsync();

        var zavrene = await UzavreniRegat.UzavriAsync(db, DateTimeOffset.Parse(ted), default);

        Assert.Equal(zavre, zavrene.Contains(zavod.Slug));
        db.ChangeTracker.Clear();
        var stav = await db.Zavody.Where(z => z.Id == zavod.Id).Select(z => z.Stav).SingleAsync();
        Assert.Equal(zavre ? StavZavodu.Odjety : StavZavodu.Vypsany, stav);
    }
}
