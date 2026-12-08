using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co rozhodčí lodi uložil, jak to jde ven.</summary>
public record TrestDto(
    int Id,
    int UcastId,
    string Lod,
    DruhTrestu Druh,
    /// <summary>Kolik otáček — číslo, kterým se o trestu mluví na vodě.</summary>
    int Otacek,
    DateTimeOffset UlozenoV,
    /// <summary><c>null</c> znamená „nikdo nezapsal", ne „nevykonala".</summary>
    DateTimeOffset? VykonanoV,
    /// <summary>
    /// Kdy ho rozhodčí vzal zpět — omyl, ne náprava. <c>null</c> = platí.
    /// Vzatý zpět trest v seznamu zůstává (Z5, ZAVER P1).
    /// </summary>
    DateTimeOffset? VzatoZpetV = null,
    /// <summary>
    /// Kdy rozhodčí vzal zpět vykonání (klepnutí na jinou loď).
    /// <c>VykonanoV</c> je pak prázdné; <c>VzateVykonaniV</c> říká, co se vzalo.
    /// </summary>
    DateTimeOffset? VykonaniVzatoZpetV = null,
    DateTimeOffset? VzateVykonaniV = null,
    /// <summary>Klíč z telefonu, pod kterým trest odešel frontou.</summary>
    Guid? Klic = null);

/// <summary>Co rozhodčí lodi ukládá za jízdy (ZPJ 44.2).</summary>
public record TrestVstup(
    int Ucast,
    DruhTrestu Druh,
    // Kdy ho rozhodčí uložil, podle hodin telefonu. Bez signálu ho appka
    // podrží; serverový čas zápisu by byl čas, kdy telefon chytil signál.
    DateTimeOffset? UlozenoV = null,
    // Klíč proti dvojímu zápisu, když trest jde frontou (ZAVER P2).
    Guid? Klic = null,
    // Loď přihláškou. Appka zná přihlášku, ne účast; do 8. 12. 2026 posílala
    // číslo přihlášky jako `ucast` a trest tak mířil jinam. S přihláškou se
    // `ucast` nečte.
    int? Prihlaska = null);

public class TrestyZaJizdySprava(AppDbContext db, TimeProvider cas)
{
    /// <summary>Kolik otáček ten trest znamená — ZPJ 44.2.</summary>
    public static int Otacek(DruhTrestu druh) => druh == DruhTrestu.Otacka360 ? 1 : 2;

    public Task<List<TrestDto>> SeznamAsync(int zavodId, int cislo, CancellationToken ct) =>
        db.TrestyZaJizdy
            .Where(t => t.Rozjizdka!.ZavodId == zavodId && t.Rozjizdka.Cislo == cislo)
            .OrderBy(t => t.UlozenoV)
            .Select(t => new TrestDto(
                t.Id,
                t.UcastId,
                t.Ucast!.Prihlaska!.Lod!.Nazev,
                t.Druh,
                t.Druh == DruhTrestu.Otacka360 ? 1 : 2,
                t.UlozenoV,
                t.VykonanoV,
                t.VzatoZpetV,
                t.VykonaniVzatoZpetV,
                t.VzateVykonaniV,
                t.Klic))
            .ToListAsync(ct);

    /// <summary>Výsledek uložení: věta chyby, nebo uložený trest.</summary>
    public record Ulozeni(string? Chyba, TrestDto? Trest = null);

    /// <summary>
    /// Uloží lodi trest.
    ///
    /// <para>
    /// <b>Podle času klepnutí</b> (ZAVER P1). Trest jde z telefonu frontou,
    /// takže smí dorazit i po dojetí rozjížďky — rozhoduje, jestli se v tu
    /// chvíli, kdy rozhodčí klepl, jelo. Před startem není co trestat; po
    /// dojetí se k tomu, co se na trati stalo, nevrací zápis, ale protest.
    /// Pozdě doručený trest se přijme do konce dne, jako jeho vzetí zpět.
    /// </para>
    ///
    /// <para>
    /// <b>Klíč proti dvojímu zápisu</b>: přijde-li týž klíč podruhé (odpověď
    /// cestou zpátky zapadla a telefon to zkusil znovu), vrátí se trest, který
    /// už je uložený, a druhý nevznikne.
    /// </para>
    /// </summary>
    public async Task<Ulozeni> UlozAsync(
        int zavodId, int cislo, TrestVstup vstup, Guid kdo, CancellationToken ct)
    {
        var rozjizdka = await db.Rozjizdky
            .FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == cislo, ct);
        if (rozjizdka is null) return new("Taková rozjížďka u téhle regaty není.");

        if (vstup.Klic is { } klic
            && await NajdiPodleKliceAsync(rozjizdka.Id, klic, ct) is { } uz)
            return new(null, uz);

        var ted = cas.GetUtcNow();
        var (ulozeno, posun) = Spolecne.CasKlienta.Kdy(vstup.UlozenoV, ted);

        if (ProcNejdeUlozit(rozjizdka, ulozeno, ted) is { } nejde) return new(nejde);

        // Loď musí být v téhle regatě — jinak by trest visel u někoho,
        // kdo s polem nepluje.
        var ucast = vstup.Prihlaska is { } prihlaska
            ? await db.Ucasti.Where(u => u.PrihlaskaId == prihlaska && u.ZavodId == zavodId)
                .Select(u => (int?)u.Id).FirstOrDefaultAsync(ct)
            : await db.Ucasti.Where(u => u.Id == vstup.Ucast && u.ZavodId == zavodId)
                .Select(u => (int?)u.Id).FirstOrDefaultAsync(ct);
        if (ucast is null) return new("Taková loď v téhle regatě není.");

        var zaznam = new TrestZaJizdy
        {
            RozjizdkaId = rozjizdka.Id,
            UcastId = ucast.Value,
            Druh = vstup.Druh,
            UlozenoV = ulozeno,
            ZapsanoV = ted,
            PosunCasu = posun,
            UlozilId = kdo,
            Klic = vstup.Klic,
        };
        db.TrestyZaJizdy.Add(zaznam);

        await db.SaveChangesAsync(ct);
        return new(null, await NajdiAsync(zaznam.Id, ct));
    }

    /// <summary>
    /// Proč trest s tímhle časem klepnutí nejde přijmout, nebo <c>null</c>.
    /// Jede-li se, platí čas, jak přišel. Po dojetí jen klepnutí mezi
    /// startem a koncem rozjížďky, a jen do konce dne, kdy se klepl.
    /// </summary>
    public static string? ProcNejdeUlozit(Rozjizdka rozjizdka, DateTimeOffset klepnuto, DateTimeOffset ted)
    {
        const string nejelo = "Rozjížďka se nejede. Dokud se nevyjelo, není co trestat.";
        const string dojeto = "Rozjížďka je dojetá. Co se stalo na trati, řeší protest, ne zápis.";
        switch (rozjizdka.Stav)
        {
            case StavRozjizdky.Probiha:
                return null;
            case StavRozjizdky.Dokoncena:
                if (rozjizdka.KonecV is not { } konec || klepnuto > konec) return dojeto;
                if (rozjizdka.StartV is { } start && klepnuto < start) return nejelo;
                return ProcNejdeVzitZpet(klepnuto, ted) is null
                    ? null
                    : "Trest došel až další den. Teď je to věc protestu.";
            default:
                return nejelo;
        }
    }

    private Task<TrestDto?> NajdiPodleKliceAsync(int rozjizdkaId, Guid klic, CancellationToken ct) =>
        Projekce(db.TrestyZaJizdy.Where(t => t.RozjizdkaId == rozjizdkaId && t.Klic == klic))
            .FirstOrDefaultAsync(ct);

    private Task<TrestDto?> NajdiAsync(int id, CancellationToken ct) =>
        Projekce(db.TrestyZaJizdy.Where(t => t.Id == id)).FirstOrDefaultAsync(ct);

    private static IQueryable<TrestDto?> Projekce(IQueryable<TrestZaJizdy> q) =>
        q.Select(t => (TrestDto?)new TrestDto(
            t.Id,
            t.UcastId,
            t.Ucast!.Prihlaska!.Lod!.Nazev,
            t.Druh,
            t.Druh == DruhTrestu.Otacka360 ? 1 : 2,
            t.UlozenoV,
            t.VykonanoV,
            t.VzatoZpetV,
            t.VykonaniVzatoZpetV,
            t.VzateVykonaniV,
            t.Klic));

    /// <summary>
    /// <b>Vezme trest zpět</b> (Z5, ZAVER P1). Vrací text chyby, nebo <c>null</c>.
    ///
    /// <para>
    /// <b>Záznam, ne smazání.</b> Do 6. 12. 2026 tu stál <c>Remove</c>
    /// a jen dokud se jelo — trest, který rozhodčí omylem dal jiné lodi,
    /// pak buď zmizel beze stopy, nebo po dojetí nešel opravit vůbec.
    /// Komise večer potřebuje obojí: že byl uložen, i že byl vzat zpět.
    /// </para>
    ///
    /// <para>
    /// <b>Podle času klepnutí, i po ukončení rozjížďky, do konce dne.</b>
    /// Vzetí zpět jde z telefonu frontou, takže dorazí klidně až po
    /// dojetí; rozhoduje, kdy rozhodčí klepl, ne kdy telefon chytil signál.
    /// Hranice je pražská půlnoc po uložení trestu — druhý den je to
    /// protest, ne oprava omylu.
    /// </para>
    ///
    /// <para>
    /// <b>Opakované vzetí zpět nic nezmění</b> — fronta posílá znovu právě
    /// tehdy, když neví, jestli to poprvé prošlo. Platí první čas.
    /// </para>
    /// </summary>
    public async Task<string?> VezmiZpetAsync(
        int zavodId, int cislo, int trest, DateTimeOffset? kdy, Guid kdo, CancellationToken ct)
    {
        var zaznam = await db.TrestyZaJizdy
            .FirstOrDefaultAsync(
                t => t.Id == trest && t.Rozjizdka!.ZavodId == zavodId
                     && t.Rozjizdka.Cislo == cislo, ct);
        if (zaznam is null) return "Takový trest u téhle rozjížďky není.";
        if (zaznam.VzatoZpetV is not null) return null;

        var (klepnuto, _) = Spolecne.CasKlienta.Kdy(kdy, cas.GetUtcNow());
        if (ProcNejdeVzitZpet(zaznam.UlozenoV, klepnuto) is { } pozde) return pozde;

        zaznam.VzatoZpetV = (klepnuto < zaznam.UlozenoV ? zaznam.UlozenoV : klepnuto).ToUniversalTime();
        zaznam.VzalZpetId = kdo;
        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// <b>Do konce dne</b> úkonu — pražská půlnoc po něm. Společné pro trest
    /// i předčasný start (<see cref="PredcasneStartySprava"/>).
    /// </summary>
    public static string? ProcNejdeVzitZpet(DateTimeOffset ulozeno, DateTimeOffset klepnuto) =>
        klepnuto >= Spolecne.Praha.PulnocPo(ulozeno)
            ? "Vzít zpět jde jen do konce dne, kdy se to zapsalo. Teď už je to věc protestu."
            : null;

    /// <summary>
    /// Zapíše, že loď trest odkroužila. <b>Zapisuje rozhodčí, ne posádka</b>
    /// (nález R34): *„abychom jim nekomplikovali život."*
    ///
    /// <para>
    /// <b>Opakovaný zápis nic nezmění</b>, platí první čas — appka ho od
    /// 6. 12. 2026 posílá frontou s časem klepnutí a fronta posílá znovu,
    /// když neví, jestli to poprvé prošlo.
    /// </para>
    /// </summary>
    public async Task<string?> VykonanAsync(
        int zavodId, int cislo, int trest, DateTimeOffset? kdy, CancellationToken ct)
    {
        var zaznam = await db.TrestyZaJizdy
            .Include(t => t.Rozjizdka)
            .FirstOrDefaultAsync(
                t => t.Id == trest && t.Rozjizdka!.ZavodId == zavodId
                     && t.Rozjizdka.Cislo == cislo, ct);
        if (zaznam is null) return "Takový trest u téhle rozjížďky není.";
        if (zaznam.VzatoZpetV is not null) return "Trest je vzatý zpět, není co vykonat.";

        if (zaznam.VykonanoV is not null) return null;

        var (vykonano, _) = Spolecne.CasKlienta.Kdy(kdy, cas.GetUtcNow());
        // Vykonání, které přijde z fronty s časem před vzetím zpět předchozího
        // vykonání, je to samé, už vzaté zpět — ne nové.
        if (zaznam.VykonaniVzatoZpetV is { } vzato && vykonano <= vzato) return null;
        zaznam.VykonanoV = (vykonano < zaznam.UlozenoV ? zaznam.UlozenoV : vykonano).ToUniversalTime();
        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// <b>Vezme zpět vykonání</b> — rozhodčí klepl na čip jiné lodi. Vrací text
    /// chyby, nebo <c>null</c>.
    ///
    /// <para>
    /// <b>Proč to existuje.</b> Od 6. 12. 2026 zapíše <i>Vykonáno</i> jedno
    /// klepnutí (Filip: jedno klepnutí, vzetí zpět na podržení). Vykonaný
    /// trest z pruhu zmizí, takže omyl by bez tohohle nešel vrátit.
    /// </para>
    ///
    /// <para>
    /// <b>Záznam, ne smazání</b>, a <b>tatáž mez jako u vzetí trestu zpět</b>:
    /// do pražské půlnoci po uložení, podle času klepnutí. Není-li co vzít
    /// zpět (nevykonáno, trest vzatý zpět, nebo vykonání zapsané až po tomhle
    /// klepnutí), nic se nezmění — fronta posílá znovu.
    /// </para>
    /// </summary>
    public async Task<string?> VezmiVykonaniZpetAsync(
        int zavodId, int cislo, int trest, DateTimeOffset? kdy, Guid kdo, CancellationToken ct)
    {
        var zaznam = await db.TrestyZaJizdy
            .FirstOrDefaultAsync(
                t => t.Id == trest && t.Rozjizdka!.ZavodId == zavodId
                     && t.Rozjizdka.Cislo == cislo, ct);
        if (zaznam is null) return "Takový trest u téhle rozjížďky není.";
        if (zaznam.VykonanoV is not { } vykonano || zaznam.VzatoZpetV is not null) return null;

        var (klepnuto, _) = Spolecne.CasKlienta.Kdy(kdy, cas.GetUtcNow());
        if (ProcNejdeVzitZpet(zaznam.UlozenoV, klepnuto) is { } pozde) return pozde;
        if (klepnuto < vykonano) return null;

        zaznam.VzateVykonaniV = vykonano;
        zaznam.VykonaniVzatoZpetV = klepnuto.ToUniversalTime();
        zaznam.VykonaniVzalZpetId = kdo;
        zaznam.VykonanoV = null;
        await db.SaveChangesAsync(ct);
        return null;
    }
}
