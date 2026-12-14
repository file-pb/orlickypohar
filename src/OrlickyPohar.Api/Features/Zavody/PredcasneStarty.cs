using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co rozhodčí u předčasného startu zapsal.</summary>
public enum DruhPredcasnehoStartu
{
    /// <summary>Loď startovala předčasně — OCS (ZPJ 29.1).</summary>
    Ocs = 0,

    /// <summary>
    /// <b>Loď se vrátila a start odčinila</b> (R40). Náprava, ne omyl: OCS
    /// platil a loď ho napravila. Proto je to <b>jiný záznam</b> než vzetí
    /// zpět, i když oba kód OCS z výsledku sundají.
    /// </summary>
    Odcineni = 1,

    /// <summary>
    /// <b>Přes čáru před startem — hrozí OCS</b> (ST9, Filip 14. 12. 2026).
    /// Klepne se už během procedury; kód OCS z toho <b>nevzniká</b>. Loď se
    /// vrátí (<see cref="Odcineni"/>), nebo velitel po startu potvrdí
    /// <see cref="Ocs"/>. Sám od sebe se z toho OCS nestane: o OCS
    /// rozhoduje telefon, který velí (*„velitelský čas je pravda, co přebije
    /// server; ostatní může maximálně doporučovat"*).
    /// </summary>
    PresCaru = 2,
}

/// <summary>
/// <b>Jeden úkon u předčasného startu</b> — OCS, nebo jeho odčinění — s časem
/// klepnutí (Z5, ZAVER P1).
///
/// <para>
/// <b>Proč to vzniklo.</b> Do 6. 12. 2026 byl OCS jen kód ve výsledku
/// a odčinění ho celou sadou smazalo. V záznamu po tom nezbylo nic, takže
/// komise večer nerozeznala omyl (rozhodčí klepl na jinou loď) od nápravy
/// (loď se vrátila za čáru). Teď je každý úkon řádek a vzetí zpět je čas
/// na tom řádku — nic se nemaže.
/// </para>
///
/// <para>
/// <b>Kód ve výsledku se z těch řádků odvozuje</b>: platí poslední úkon,
/// který není vzatý zpět. OCS → kód OCS; odčinění nebo nic → kód OCS pryč.
/// Zapisuje se touž cestou jako cílová obrazovka (<see cref="ZapisSprava.UlozAsync"/>),
/// aby loď nedostávala kód dvěma cestami, které by se rozešly.
/// </para>
/// </summary>
public class UkonPredcasnehoStartu
{
    public int Id { get; set; }

    /// <summary>
    /// Klíč z telefonu proti dvojímu zápisu: OCS jde frontou a týž klíč
    /// podruhé vrátí uložený úkon (ZAVER P2).
    /// </summary>
    public Guid? Klic { get; set; }

    public int RozjizdkaId { get; set; }
    public Rozjizdka? Rozjizdka { get; set; }

    /// <summary>Loď přihláškou — tou se adresuje i zápis výsledků.</summary>
    public int PrihlaskaId { get; set; }
    public Prihlaska? Prihlaska { get; set; }

    public DruhPredcasnehoStartu Druh { get; set; }

    /// <summary>Kdy rozhodčí klepl — čas z telefonu, prošel-li oknem <see cref="Spolecne.CasKlienta"/>.</summary>
    public DateTimeOffset KdyV { get; set; }

    /// <summary>Kdy to došlo na server.</summary>
    public DateTimeOffset ZapsanoV { get; set; }

    public Guid ZapsalId { get; set; }
    public Uzivatel? Zapsal { get; set; }

    /// <summary>Kdy rozhodčí úkon vzal zpět (omyl). <c>null</c> = platí.</summary>
    public DateTimeOffset? VzatoZpetV { get; set; }

    public Guid? VzalZpetId { get; set; }
}

/// <summary>Úkon u předčasného startu, jak jde ven — i vzatý zpět.</summary>
public record UkonPredcasnehoStartuDto(
    int Id,
    int PrihlaskaId,
    string Lod,
    DruhPredcasnehoStartu Druh,
    DateTimeOffset KdyV,
    DateTimeOffset? VzatoZpetV,
    /// <summary>Klíč z telefonu, pod kterým úkon odešel frontou.</summary>
    Guid? Klic = null);

/// <summary>OCS, nebo odčinění, jedné lodi.</summary>
public record PredcasnyStartVstup(
    int Prihlaska,
    DruhPredcasnehoStartu Druh,
    /// <summary>Kdy rozhodčí klepl, podle hodin telefonu.</summary>
    DateTimeOffset? KdyV = null,
    /// <summary>Klíč proti dvojímu zápisu z fronty v telefonu.</summary>
    Guid? Klic = null);

public class PredcasneStartySprava(AppDbContext db, TimeProvider cas, ZapisSprava zapis)
{
    /// <summary>Výsledek úkonu: chyba, souběh (zkusit znovu), nebo nový řádek.</summary>
    public record Vysledek(string? Chyba, bool Soubeh = false, UkonPredcasnehoStartuDto? Ukon = null);

    public Task<List<UkonPredcasnehoStartuDto>> SeznamAsync(int zavodId, int cislo, CancellationToken ct) =>
        db.UkonyPredcasnehoStartu
            .Where(u => u.Rozjizdka!.ZavodId == zavodId && u.Rozjizdka.Cislo == cislo)
            .OrderBy(u => u.KdyV).ThenBy(u => u.Id)
            .Select(u => new UkonPredcasnehoStartuDto(
                u.Id, u.PrihlaskaId, u.Prihlaska!.Lod!.Nazev, u.Druh, u.KdyV, u.VzatoZpetV, u.Klic))
            .ToListAsync(ct);

    /// <summary>
    /// Zapíše OCS, nebo odčinění. <b>Podle času klepnutí</b>, i po ukončení
    /// rozjížďky — do uznání regaty; po něm to odmítne zápis výsledků sám.
    /// <para>
    /// Odčinit jde jen loď, které OCS právě platí. Kód OCS zapsaný starší
    /// cestou (celou sadou, bez řádku) se počítá taky — jinak by po
    /// aktualizaci appky nešel odčinit předčasný start z rána.
    /// </para>
    /// </summary>
    public async Task<Vysledek> ZapisAsync(
        int zavodId, int cislo, PredcasnyStartVstup vstup, Guid kdo, CancellationToken ct)
    {
        var rozjizdka = await db.Rozjizdky
            .FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == cislo, ct);
        if (rozjizdka is null) return new("Taková rozjížďka u téhle regaty není.");

        // Týž klíč podruhé: odpověď zapadla a telefon to zkusil znovu.
        if (vstup.Klic is { } klic)
        {
            var uz = await db.UkonyPredcasnehoStartu
                .Where(u => u.RozjizdkaId == rozjizdka.Id && u.Klic == klic)
                .Select(u => new UkonPredcasnehoStartuDto(
                    u.Id, u.PrihlaskaId, u.Prihlaska!.Lod!.Nazev, u.Druh, u.KdyV, u.VzatoZpetV, u.Klic))
                .FirstOrDefaultAsync(ct);
            if (uz is not null) return new(null, Ukon: uz);
        }

        var zavod = await db.Zavody.Where(z => z.Id == zavodId)
            .Select(z => new { z.SerieId, Uznana = z.VysledkyUznanoV != null }).FirstAsync(ct);
        if (Uznani.ProcNejdeUkon(UkonNadRegatou.ZapisSady, zavod.Uznana) is { } uznana) return new(uznana);
        var serieId = zavod.SerieId;
        var lod = await db.Prihlasky
            .Where(p => p.Id == vstup.Prihlaska && p.SerieId == serieId)
            .Select(p => p.Lod!.Nazev)
            .FirstOrDefaultAsync(ct);
        if (lod is null) return new("Taková loď v téhle regatě není.");

        var ted = cas.GetUtcNow();
        var (kdy, _) = Spolecne.CasKlienta.Kdy(vstup.KdyV, ted);

        // Přes čáru jen před startem: po startovním znamení už je to OCS
        // (ZPJ 29.1), a ten velitel potvrdí sám.
        if (vstup.Druh == DruhPredcasnehoStartu.PresCaru && rozjizdka.Stav != StavRozjizdky.Planovana)
            return new("Přes čáru se zapisuje před startem. Po startu zapiš OCS.");

        var platiPred = await PlatiAsync(rozjizdka.Id, vstup.Prihlaska, ct);
        if (vstup.Druh == DruhPredcasnehoStartu.Odcineni && platiPred is not (Platí.Ocs or Platí.PresCaru))
            return new("Ta loď v téhle rozjížďce OCS nemá, není co odčinit.");

        var ukon = new UkonPredcasnehoStartu
        {
            RozjizdkaId = rozjizdka.Id,
            PrihlaskaId = vstup.Prihlaska,
            Druh = vstup.Druh,
            KdyV = kdy.ToUniversalTime(),
            ZapsanoV = ted,
            ZapsalId = kdo,
            Klic = vstup.Klic,
        };
        db.UkonyPredcasnehoStartu.Add(ukon);

        var v = await PromitniAsync(rozjizdka, vstup.Prihlaska, ct);
        if (v.Chyba is not null) return v;

        // <b>Push jen té lodi</b> (ZA6-2, Filip 14. 12. 2026): ostatních se to
        // netýká a v nejhorší minutě by je to zahltilo. Až po uložení úkonu —
        // zpráva o zápisu, který neprošel, by lhala.
        var zprava = vstup.Druh switch
        {
            DruhPredcasnehoStartu.PresCaru => Upozorneni.Zpravy.PresCaru(lod),
            DruhPredcasnehoStartu.Ocs => Upozorneni.Zpravy.Ocs(lod),
            _ => platiPred == Platí.PresCaru
                ? Upozorneni.Zpravy.VratilaSe(lod)
                : Upozorneni.Zpravy.OdcinilaOcs(lod),
        };
        await new Upozorneni.UpozorneniSprava(db, cas).ZaradLodiAsync(
            rozjizdka.ZavodId, vstup.Prihlaska, zprava, ct, spesne: true);
        await db.SaveChangesAsync(ct);

        return v with { Ukon = new(ukon.Id, ukon.PrihlaskaId, lod, ukon.Druh, ukon.KdyV, null, ukon.Klic) };
    }

    /// <summary>
    /// <b>Vezme úkon zpět</b> — omyl. Záznam zůstane s časem vzetí zpět
    /// a kód ve výsledku se odvodí znovu z toho, co platí. Do konce dne
    /// úkonu (<see cref="TrestyZaJizdySprava.ProcNejdeVzitZpet"/>);
    /// opakované vzetí zpět nic nezmění.
    /// </summary>
    public async Task<Vysledek> VezmiZpetAsync(
        int zavodId, int cislo, int id, DateTimeOffset? kdy, Guid kdo, CancellationToken ct)
    {
        var ukon = await db.UkonyPredcasnehoStartu
            .Include(u => u.Rozjizdka)
            .FirstOrDefaultAsync(
                u => u.Id == id && u.Rozjizdka!.ZavodId == zavodId && u.Rozjizdka.Cislo == cislo, ct);
        if (ukon is null) return new("Takový zápis u téhle rozjížďky není.");
        if (ukon.VzatoZpetV is not null) return new(null);

        var uznanaRegata = await db.Zavody.AnyAsync(z => z.Id == zavodId && z.VysledkyUznanoV != null, ct);
        if (Uznani.ProcNejdeUkon(UkonNadRegatou.ZapisSady, uznanaRegata) is { } uznana) return new(uznana);

        var (klepnuto, _) = Spolecne.CasKlienta.Kdy(kdy, cas.GetUtcNow());
        if (TrestyZaJizdySprava.ProcNejdeVzitZpet(ukon.KdyV, klepnuto) is { } pozde) return new(pozde);

        ukon.VzatoZpetV = (klepnuto < ukon.KdyV ? ukon.KdyV : klepnuto).ToUniversalTime();
        ukon.VzalZpetId = kdo;

        return await PromitniAsync(ukon.Rozjizdka!, ukon.PrihlaskaId, ct);
    }

    private enum Platí { Nic, Ocs, PresCaru }

    /// <summary>
    /// Co lodi teď platí — podle řádků, nebo podle kódu bez nich? Přes čáru
    /// se počítá jen z téže procedury (<see cref="PredcasneStarty.PresCaruPlati"/>).
    /// </summary>
    private async Task<Platí> PlatiAsync(int rozjizdkaId, int prihlaska, CancellationToken ct)
    {
        var posledni = await db.UkonyPredcasnehoStartu
            .Where(u => u.RozjizdkaId == rozjizdkaId && u.PrihlaskaId == prihlaska && u.VzatoZpetV == null)
            .OrderByDescending(u => u.KdyV).ThenByDescending(u => u.Id)
            .Select(u => new { u.Druh, u.KdyV, u.Rozjizdka!.StartV, u.Rozjizdka.Zavod!.DelkaProceduryMin })
            .FirstOrDefaultAsync(ct);
        if (posledni is not null)
            return posledni.Druh switch
            {
                DruhPredcasnehoStartu.Ocs => Platí.Ocs,
                DruhPredcasnehoStartu.PresCaru
                    when PredcasneStarty.PresCaruPlati(posledni.KdyV, posledni.StartV, posledni.DelkaProceduryMin)
                    => Platí.PresCaru,
                _ => Platí.Nic,
            };

        return await db.Vysledky.AnyAsync(
            v => v.RozjizdkaId == rozjizdkaId && v.Ucast!.PrihlaskaId == prihlaska && v.Kod == KodVysledku.Ocs, ct)
            ? Platí.Ocs
            : Platí.Nic;
    }

    /// <summary>
    /// Propíše do výsledku, co z úkonů platí, a uloží i rozpracované řádky
    /// úkonů — <b>jedním krokem</b>: zápis výsledků je jediný
    /// <c>SaveChanges</c> v transakci, takže úkon bez kódu ani kód bez úkonu
    /// nevznikne.
    /// <para>
    /// Sada se skládá z výsledků, které rozjížďka má, a změní se v ní jediná
    /// loď — totéž, co dřív skládala appka. Časy dojezdu se neposílají, takže
    /// se nepřepíší. Když se kód nemění, sada se neposílá vůbec a uloží se
    /// jen úkon (zápis výsledků by zbytečně posunul revizi cílové obrazovce).
    /// </para>
    /// </summary>
    private async Task<Vysledek> PromitniAsync(Rozjizdka rozjizdka, int prihlaska, CancellationToken ct)
    {
        // Rozpracované řádky (nový úkon, čas vzetí zpět) v dotazu ještě nejsou;
        // poslední platný úkon se proto skládá z databáze i z paměti.
        var vDatabazi = await db.UkonyPredcasnehoStartu
            .Where(u => u.RozjizdkaId == rozjizdka.Id && u.PrihlaskaId == prihlaska)
            .ToListAsync(ct);
        var ocs = vDatabazi
            .Concat(db.ChangeTracker.Entries<UkonPredcasnehoStartu>()
                .Where(e => e.State == EntityState.Added).Select(e => e.Entity))
            .Where(u => u.PrihlaskaId == prihlaska && u.RozjizdkaId == rozjizdka.Id && u.VzatoZpetV == null)
            .OrderByDescending(u => u.KdyV).ThenByDescending(u => u.Id == 0 ? int.MaxValue : u.Id)
            .FirstOrDefault()?.Druh == DruhPredcasnehoStartu.Ocs;

        var vysledky = await db.Vysledky
            .Where(v => v.RozjizdkaId == rozjizdka.Id)
            .Select(v => new { v.Ucast!.PrihlaskaId, v.PoradiVCili, v.Kod })
            .ToListAsync(ct);
        var ma = vysledky.FirstOrDefault(v => v.PrihlaskaId == prihlaska);
        var maOcs = ma?.Kod == KodVysledku.Ocs;

        if (ocs == maOcs)
        {
            await db.SaveChangesAsync(ct);
            return new(null);
        }

        var radky = vysledky
            .Where(v => v.PrihlaskaId != prihlaska)
            .Select(v => new ZapisRadekVstup(v.PrihlaskaId, v.PoradiVCili, v.Kod, null))
            .ToList();
        // Loď s OCS pořadí nemá — kód pořadí nahrazuje (`Zapis.ProcNejdeUlozit`).
        // Bez OCS zůstane, co měla: pořadí, nebo nic.
        radky.Add(ocs
            ? new ZapisRadekVstup(prihlaska, null, KodVysledku.Ocs, null)
            : new ZapisRadekVstup(prihlaska, ma?.PoradiVCili, null, null));

        var ulozeni = await zapis.UlozAsync(rozjizdka, radky, ct, kdo: null, revize: rozjizdka.Revize, rozhodci: true);
        if (ulozeni.Chyba is not null)
        {
            // Úkon se bez kódu neuloží; z kontextu pryč, ať ho nic nedopíše.
            foreach (var e in db.ChangeTracker.Entries<UkonPredcasnehoStartu>().ToList())
                if (e.State == EntityState.Added) e.State = EntityState.Detached;
                else e.Reload();
            return new(ulozeni.Chyba, Soubeh: ulozeni.Konflikt);
        }
        return new(null);
    }
}

/// <summary>Pravidla „přes čáru", společná zápisu i kartě posádky.</summary>
public static class PredcasneStarty
{
    /// <summary>
    /// <b>Přes čáru platí jen v proceduře, ve které padl</b> (ST9-5). Po
    /// odvolání nebo odkladu je nový start nová procedura a výstraha
    /// k té staré neplatí: zápis před začátkem dnešní procedury
    /// (<c>startV − délka</c>) se nepočítá, a bez času startu (visí
    /// opakovač, odklad bez času) neplatí žádný.
    /// </summary>
    public static bool PresCaruPlati(DateTimeOffset kdy, DateTimeOffset? startV, int delkaProceduryMin) =>
        startV is { } start && kdy >= start.AddMinutes(-delkaProceduryMin);
}
