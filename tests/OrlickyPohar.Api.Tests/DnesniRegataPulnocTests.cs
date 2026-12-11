using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Tracker;
using OrlickyPohar.Api.Features.Okna;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Trasy;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>„Dnes" je pražský den, ne den v UTC.</b>
/// <para>
/// Do 12. 12. 2026 bral <c>ZavodnikSprava.DnesniAsync</c> datum z UTC,
/// takže mezi pražskou půlnocí a jednou (v létě dvěma) ráno regata „dnes"
/// nebyla: posádka v první den regaty — a u 24hodinovky i přes noc
/// z prvního dne na druhý ne, protože ten se počítal správně jen náhodou
/// — viděla obrazovku „dnes nejedete", a telefon, kterému server odmítl
/// trasu, slyšel „loď dnes nejede" a přestal to zkoušet. Odhalil to běh
/// CI 48896019964 v 00:15 pražského času. Hodiny jsou tu podvržené, aby
/// test nezávisel na tom, kdy běží.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class DnesniRegataPulnocTests(PostgresFixture fixture)
{
    private sealed class Hodiny(DateTimeOffset ted) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => ted;
    }

    /// <summary>Loď s klíčem, zapsaná na regatu od <paramref name="od"/> do <paramref name="doDne"/>; okno regaty žádné.</summary>
    private static async Task<KlicLodi> LodNaRegateAsync(AppDbContext db, DateOnly od, DateOnly? doDne)
    {
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var u = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Kapitán {znacka}" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Uzivatele.Add(u);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var lod = new Lod { Nazev = $"PULNOC {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        var serie = new Serie { Slug = $"pulnoc-{znacka}", Nazev = "Půlnoc", Rok = od.Year };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Půlnoční regata", Datum = od, DatumKonce = doDne,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id });

        var klic = new KlicLodi
        {
            LodId = lod.Id,
            Otisk = Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N"),
            Jmeno = $"Posádka {znacka}",
            VydalUcetId = u.Id,
            VydanV = DateTimeOffset.UtcNow,
        };
        db.Klice.Add(klic);
        await db.SaveChangesAsync();
        return klic;
    }

    /// <summary>
    /// Okamžik v UTC, regata (od–do) a jestli je v tu chvíli v Praze „dnes".
    /// Zimní čas je +1, letní +2; řádky kolem půlnoci jsou ty, kde se UTC
    /// a Praha liší dnem.
    /// </summary>
    public static TheoryData<string, string, string?, bool> Pripady => new()
    {
        // Zima (+1): 00:15 v Praze prvního dne regaty — případ z CI.
        { "2027-01-15T23:15:00Z", "2027-01-16", null, true },
        // Zima: 23:59 v Praze posledního dne ještě platí.
        { "2027-01-16T22:59:00Z", "2027-01-16", null, true },
        // Zima: 00:15 v Praze den po regatě už ne, i když v UTC je pořád její den.
        { "2027-01-16T23:15:00Z", "2027-01-16", null, false },
        // Zima: 23:30 v Praze den před regatou ještě ne.
        { "2027-01-15T22:30:00Z", "2027-01-16", null, false },
        // Léto (+2): 01:30 v Praze prvního dne regaty.
        { "2027-07-09T23:30:00Z", "2027-07-10", null, true },
        // Léto: 00:30 v Praze den po regatě už ne.
        { "2027-07-10T22:30:00Z", "2027-07-10", null, false },
        // 24hodinovka v létě: noc z prvního dne na druhý platí celá…
        { "2027-06-12T22:30:00Z", "2027-06-12", "2027-06-13", true },
        // …23:30 v Praze druhého dne taky…
        { "2027-06-13T21:30:00Z", "2027-06-12", "2027-06-13", true },
        // …a 00:30 v Praze třetího dne už ne.
        { "2027-06-13T22:30:00Z", "2027-06-12", "2027-06-13", false },
    };

    [Theory]
    [MemberData(nameof(Pripady))]
    public async Task Obrazovka_posadky_bere_prazsky_den(string ted, string od, string? doDne, bool jede)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var klic = await LodNaRegateAsync(db, DateOnly.Parse(od), doDne is null ? null : DateOnly.Parse(doDne));

        var dnes = await new ZavodnikSprava(db, new Hodiny(DateTimeOffset.Parse(ted))).DnesAsync(klic, default);

        Assert.Equal(jede, dnes is not null);
    }

    /// <summary>
    /// Trasa mimo okno: loď, která v pražský den regaty jede, čeká na
    /// rozpravu (<c>MimoOkno</c>, telefon zkouší dál); ostatní dny dostane
    /// <c>LodDnesNejede</c> a telefon přestane.
    /// </summary>
    [Theory]
    [MemberData(nameof(Pripady))]
    public async Task Odmitnuti_trasy_bere_prazsky_den(string ted, string od, string? doDne, bool jede)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var klic = await LodNaRegateAsync(db, DateOnly.Parse(od), doDne is null ? null : DateOnly.Parse(doDne));
        var hodiny = new Hodiny(DateTimeOffset.Parse(ted));
        var trasy = new TrasySprava(db, hodiny, new OknaSprava(db, hodiny, new NastaveniSprava(db, hodiny)));

        var (trasa, duvod) = await trasy.ZalozAsync(
            klic, new ZalozTrasuVstup($"t-{Guid.NewGuid():N}", "PULNOC", null, ZdrojTrasy.Gps,
                DateTimeOffset.Parse(ted)), default);

        Assert.Null(trasa);
        Assert.Equal(jede ? DuvodOdmitnutiTrasy.MimoOkno : DuvodOdmitnutiTrasy.LodDnesNejede, duvod);
    }
}
