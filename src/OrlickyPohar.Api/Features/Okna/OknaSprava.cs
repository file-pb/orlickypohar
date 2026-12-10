using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Tracker;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Okna;

/// <summary>Co pořadatel pošle, když rozpravou okno otevírá.</summary>
/// <param name="TrvaniHodin">
/// Jak dlouho smí okno nejdéle běžet. Prázdné znamená
/// <see cref="OknoRegaty.VychoziHodin"/>; dvacetičtyřhodinovka si řekne
/// o víc.
/// </param>
public record RozpravaVstup(int? TrvaniHodin);

/// <summary>
/// Co po závodním dni zůstalo otevřené.
/// <para>
/// <b>Uzavření dne je ten okamžik, kdy se to dá říct</b> (Filip, 24. 10.
/// 2026: *„logické pojistky, aby nám tam nezůstávaly takové věci"*).
/// Pořadatel ho dělá tak jako tak, takže se na něj dá pověsit kontrola —
/// stejně jako rozprava nese otevření okna i zámek nastavení.
/// </para>
/// <para>
/// <b>Nic se tím nezavírá.</b> Konec rozjížďky je rozhodnutí rozhodčího,
/// ne dopočet; systém proto jen řekne, co zbylo, a nechá to na člověku.
/// </para>
/// </summary>
/// <param name="Rozjizdky">Čísla rozjížděk, které pořád „běží".</param>
/// <param name="RozdelaneTrasy">
/// Trasy, které telefon nedokončil. Po tvrdém konci okna už do nich
/// nikdo nic nepošle, takže zůstanou rozdělané napořád.
/// </param>
public record ZustaloOtevrene(IReadOnlyList<int> Rozjizdky, int RozdelaneTrasy)
{
    public bool Neco => Rozjizdky.Count > 0 || RozdelaneTrasy > 0;
}

/// <summary>Okno tak, jak ho vidí pořadatel i telefon.</summary>
public record OknoDto(
    int Id,
    int Den,
    DateTimeOffset OtevrenoV,
    DateTimeOffset TvrdyKonec,
    DateTimeOffset? ZavrenoV,
    bool Bezi,
    /// <summary>Co po dni zůstalo otevřené. Plní se jen při uzavírání.</summary>
    ZustaloOtevrene? Zbylo = null);

/// <summary>Okno i s regatou, ke které patří. Telefon si bere obojí.</summary>
public record OknoRegatyDto(
    int Id,
    int ZavodId,
    string Serie,
    string Zavod,
    string Nazev,
    int Den,
    DateTimeOffset OtevrenoV,
    DateTimeOffset TvrdyKonec,
    DateTimeOffset? ZavrenoV,
    bool Bezi);

/// <summary>
/// Okna závodních dnů: kdy smí tracker zaznamenávat.
/// <para>
/// <b>Jedno běžící okno na regatu.</b> Rozprava se smí odkliknout kolikrát
/// chce — druhé okno nezaloží, vrátí to běžící. Na vodě se klikne dvakrát
/// častěji, než se nekline vůbec, a chybová hláška by pořadateli v tu
/// chvíli nijak nepomohla.
/// </para>
/// </summary>
public class OknaSprava(AppDbContext db, TimeProvider cas, NastaveniSprava nastaveni)
{
    /// <summary>Stavy účasti, ve kterých loď na regatě závodí.</summary>
    private static readonly StavUcasti[] NaZavode =
        [StavUcasti.Prihlasena, StavUcasti.Potvrzena];

    /// <summary>
    /// Otevře okno rozpravou, nebo vrátí to, které už běží. Druhá hodnota
    /// říká, jestli okno vzniklo teď.
    /// </summary>
    public async Task<(OknoDto Okno, bool Nove)> OtevriAsync(
        int zavodId, Guid kdo, int? trvaniHodin, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();

        // <b>Souběh dvou rozprav naráz</b> (konzilium Průvodce dnem, bod 5):
        // bez zámku by oba požadavky viděly „nic neběží" a založily dvě okna
        // se stejným číslem dne. Stejné pořadí zámků jako konec dne.
        await using var tx = await ZamekRegaty.ZacniAsync(db, ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);

        if (await BeziciAsync(zavodId, ted, ct) is { } uzBezi)
            return (Dto(uzBezi, ted), false);

        var hodin = Math.Clamp(
            trvaniHodin ?? OknoRegaty.VychoziHodin, 1, OknoRegaty.NejvicHodin);

        // Den se počítá z toho, kolikátá rozprava to je, ne z kalendáře:
        // dvacetičtyřhodinovka má jedno okno přes dva kalendářní dny.
        var den = await db.Okna.CountAsync(o => o.ZavodId == zavodId, ct) + 1;

        var okno = new OknoRegaty
        {
            ZavodId = zavodId,
            Den = den,
            OtevrenoV = ted,
            OtevrelId = kdo,
            TvrdyKonec = ted.AddHours(hodin),
        };

        db.Okna.Add(okno);
        await db.SaveChangesAsync(ct);

        // Rozprava nese tři věci naráz: otevře okno, zamkne nastavení
        // zobrazení a je to check-in. Je to dobře, protože se nedá udělat
        // půlka — a když se neodklikne vůbec, okno se neotevře, tracker
        // neběží a zůstane odemčené nastavení, které nemá na co působit.
        await nastaveni.ZamkniAsync(zavodId, ted, ct);
        if (tx is not null) await tx.CommitAsync(ct);

        return (Dto(okno, ted), true);
    }

    /// <summary>Jak dlouho po rozpravě jde omylem otevřený den vrátit.</summary>
    public static readonly TimeSpan VraceniDne = TimeSpan.FromMinutes(15);

    /// <summary>
    /// <b>Proč nový den otevřít nejde</b> (konzilium Průvodce dnem, bod 5).
    /// Brání jen omyl: zrušená regata, regata mimo vypsanou a odjetou, dnešek
    /// mimo dny regaty (bez ±1 dne) a uznaná regata. Vrací větu se jménem
    /// regaty a dnem, nebo <c>null</c>. Běžící okno se tu nehodnotí — druhá
    /// rozprava ho záměrně vrací.
    /// </summary>
    public async Task<string?> ProcNeotevritAsync(int zavodId, CancellationToken ct)
    {
        var z = await db.Zavody
            .Where(x => x.Id == zavodId)
            .Select(x => new { x.Nazev, x.Stav, x.Datum, x.DatumKonce, x.VysledkyUznanoV })
            .FirstOrDefaultAsync(ct);
        if (z is null) return "Taková regata není.";

        var dnes = Praha.Den(cas.GetUtcNow());
        var konec = z.DatumKonce ?? z.Datum;
        static string D(DateOnly d) => $"{d.Day}. {d.Month}.";

        if (z.Stav == StavZavodu.Zruseny) return $"Nejde: {z.Nazev} je zrušená.";
        if (z.Stav is not (StavZavodu.Vypsany or StavZavodu.Odjety))
            return $"Nejde: {z.Nazev} ještě není vypsaná.";
        if (dnes < z.Datum || dnes > konec)
            return $"Nejde: {z.Nazev} je {(konec == z.Datum ? D(z.Datum) : $"{D(z.Datum)}–{D(konec)}")}, dnes je {D(dnes)}";
        if (z.VysledkyUznanoV is not null)
            return $"Nejde: {z.Nazev} je uznaná. Den se otevře až po vzetí uznání zpět.";
        return null;
    }

    /// <summary>
    /// <b>Vrátí omylem otevřený den</b> (konzilium Průvodce dnem, otázka 2,
    /// 7 : 0). Jen do <see cref="VraceniDne"/> od rozpravy a jen dokud se nic
    /// nestalo: nepadl start, telefon neposlal trasu a nikdo nesáhl do
    /// listiny. Pak okno smaže, odemkne nastavení, které tahle rozprava
    /// zamkla, a tím i listinu a počítadlo dne. Poloviční vrácení není.
    /// Do historie nastavení se zapíše, kdo a kdy den vrátil.
    /// </summary>
    public async Task<string?> VratAsync(int zavodId, Guid kdo, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        await using var tx = await ZamekRegaty.ZacniAsync(db, ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);

        var okno = await db.Okna
            .Where(o => o.ZavodId == zavodId)
            .OrderByDescending(o => o.OtevrenoV)
            .FirstOrDefaultAsync(ct);

        if (okno is null || !okno.Bezi(ted)) return "Žádný otevřený den tu není.";
        if (ted - okno.OtevrenoV > VraceniDne)
            return $"Den je otevřený déle než {VraceniDne.TotalMinutes:0} minut, vrátit ho už nejde.";
        if (await db.Rozjizdky.AnyAsync(r => r.ZavodId == zavodId && r.StartV >= okno.OtevrenoV, ct))
            return "Vrátit nejde: od otevření dne už padl start.";
        if (await db.Trasy.AnyAsync(t => t.OknoId == okno.Id, ct))
            return "Vrátit nejde: telefony už posílají trasu.";
        if (await db.Ucasti.Where(u => u.ZavodId == zavodId).SelectMany(u => u.Zmeny)
                .AnyAsync(z => z.Kdy >= okno.OtevrenoV, ct))
            return "Vrátit nejde: od otevření dne se změnila startovní listina.";

        db.Okna.Remove(okno);

        var jine = await db.Okna.AnyAsync(o => o.ZavodId == zavodId && o.Id != okno.Id, ct);
        var n = await db.NastaveniTrackeru.Include(x => x.Zmeny).FirstOrDefaultAsync(x => x.ZavodId == zavodId, ct);
        if (n is not null && !jine && n.ZamcenoV == okno.OtevrenoV)
        {
            n.ZamcenoV = null;
            n.Zmeny.Add(new ZmenaNastaveniTrackeru
            {
                Kdy = ted,
                UzivatelId = kdo,
                ZPosadky = n.CoVidiPosadky,
                NaPosadky = n.CoVidiPosadky,
                ZVen = n.ZivyPrenosVen,
                NaVen = n.ZivyPrenosVen,
                ZJizdy = n.JizdyPoRegateVerejne,
                NaJizdy = n.JizdyPoRegateVerejne,
                Duvod = $"Omylem otevřený den vrácen (rozprava v {Praha.Cas(okno.OtevrenoV):H:mm}).",
                PoZamku = true,
            });
        }

        await db.SaveChangesAsync(ct);
        if (tx is not null) await tx.CommitAsync(ct);
        return null;
    }

    /// <summary>
    /// Uzavře den. Když žádné okno neběží, vrátí poslední — zavřít zavřené
    /// není chyba, jen nic nedělá.
    /// </summary>
    public async Task<OknoDto?> UzavriAsync(int zavodId, Guid kdo, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();

        if (await BeziciAsync(zavodId, ted, ct) is { } okno)
        {
            okno.ZavrenoV = ted;
            okno.ZavrelId = kdo;
            await db.SaveChangesAsync(ct);
            return Dto(okno, ted) with { Zbylo = await ZbyloAsync(zavodId, okno, ct) };
        }

        var posledni = await db.Okna
            .Where(o => o.ZavodId == zavodId)
            .OrderByDescending(o => o.OtevrenoV)
            .FirstOrDefaultAsync(ct);

        return posledni is null ? null : Dto(posledni, ted);
    }

    /// <summary>
    /// Co po dni zůstalo otevřené. Volá se při uzavírání, aby to pořadatel
    /// viděl ve chvíli, kdy s tím ještě může něco udělat.
    /// </summary>
    public async Task<ZustaloOtevrene> ZbyloAsync(
        int zavodId, OknoRegaty okno, CancellationToken ct)
    {
        var rozjizdky = await db.Rozjizdky
            .Where(r => r.ZavodId == zavodId && r.Stav == StavRozjizdky.Probiha)
            .OrderBy(r => r.Cislo)
            .Select(r => r.Cislo)
            .ToListAsync(ct);

        var trasy = await db.Trasy
            .CountAsync(t => t.OknoId == okno.Id && !t.Dokoncena, ct);

        return new ZustaloOtevrene(rozjizdky, trasy);
    }

    public async Task<List<OknoDto>> SeznamAsync(int zavodId, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        var okna = await db.Okna
            .Where(o => o.ZavodId == zavodId)
            .OrderBy(o => o.Den)
            .ToListAsync(ct);

        return [.. okna.Select(o => Dto(o, ted))];
    }

    /// <summary>Okno, které u téhle regaty právě běží.</summary>
    public async Task<OknoRegaty?> BeziciAsync(int zavodId, DateTimeOffset kdy, CancellationToken ct)
    {
        var okna = await db.Okna
            .Where(o => o.ZavodId == zavodId && o.OtevrenoV <= kdy && o.TvrdyKonec > kdy)
            .ToListAsync(ct);

        return okna.FirstOrDefault(o => o.Bezi(kdy));
    }

    /// <summary>
    /// <b>Jede loď v některý z daných dnů podle přihlášek?</b> Účast ve
    /// stavu, ve kterém se závodí, na nezrušené regatě, jejíž dny ten den
    /// kryjí. Okno se tu neptá — tohle odpovídá na otázku „čeká loď na
    /// rozpravu, nebo dnes vůbec nejede?", kterou samotné okno nerozliší
    /// (`TrasySprava.ZalozAsync`, krok 2a posádky na regatu).
    /// </summary>
    public Task<bool> JedeAsync(int lodId, DateOnly den, DateOnly den2, CancellationToken ct) =>
        db.Ucasti.AnyAsync(u =>
            u.Prihlaska!.LodId == lodId
            && NaZavode.Contains(u.Stav)
            && u.Zavod!.Stav != StavZavodu.Zruseny
            && ((u.Zavod.Datum <= den && (u.Zavod.DatumKonce ?? u.Zavod.Datum) >= den)
                || (u.Zavod.Datum <= den2 && (u.Zavod.DatumKonce ?? u.Zavod.Datum) >= den2)), ct);

    /// <summary>
    /// Okno, ve kterém tahle loď právě smí zaznamenávat. Hledá se přes
    /// účast: <b>loď, která v regatě není, nemá co trackovat.</b>
    /// <para>
    /// Když okna běží dvě (dvě regaty téhož dne, což se nestává, ale
    /// vyloučit to nejde), bere se to, které se otevřelo později — tedy
    /// to, na které se právě jede.
    /// </para>
    /// </summary>
    public async Task<OknoRegaty?> ProLodAsync(int lodId, DateTimeOffset kdy, CancellationToken ct)
    {
        var okna = await db.Okna
            .Where(o => o.OtevrenoV <= kdy && o.TvrdyKonec > kdy)
            .Where(o => db.Ucasti.Any(u =>
                u.ZavodId == o.ZavodId
                && u.Prihlaska!.LodId == lodId
                && NaZavode.Contains(u.Stav)))
            .OrderByDescending(o => o.OtevrenoV)
            .ToListAsync(ct);

        return okna.FirstOrDefault(o => o.Bezi(kdy));
    }

    /// <summary>
    /// Okna, kterými se má telefon řídit: co běží teď a co se dnes otevřelo.
    /// <para>
    /// <b>Stahuje se dopředu a platí i bez signálu</b> — tvrdý konec si
    /// telefon pamatuje a řídí se jím, i když se na síť celý den nedostane.
    /// Změna od pořadatele se projeví, až signál chytí.
    /// </para>
    /// </summary>
    public async Task<List<OknoRegatyDto>> ProTelefonAsync(int lodId, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        var od = ted.AddHours(-OknoRegaty.NejvicHodin);

        var okna = await db.Okna
            .Where(o => o.OtevrenoV >= od)
            .Where(o => db.Ucasti.Any(u =>
                u.ZavodId == o.ZavodId
                && u.Prihlaska!.LodId == lodId
                && NaZavode.Contains(u.Stav)))
            .Include(o => o.Zavod!).ThenInclude(z => z.Serie)
            .OrderByDescending(o => o.OtevrenoV)
            .ToListAsync(ct);

        return
        [
            .. okna.Select(o => new OknoRegatyDto(
                o.Id,
                o.ZavodId,
                o.Zavod!.Serie!.Slug,
                o.Zavod.Slug,
                o.Zavod.Nazev,
                o.Den,
                o.OtevrenoV,
                o.TvrdyKonec,
                o.ZavrenoV,
                o.Bezi(ted))),
        ];
    }

    private static OknoDto Dto(OknoRegaty o, DateTimeOffset ted) =>
        new(o.Id, o.Den, o.OtevrenoV, o.TvrdyKonec, o.ZavrenoV, o.Bezi(ted));
}
