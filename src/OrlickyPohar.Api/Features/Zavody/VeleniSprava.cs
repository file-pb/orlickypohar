using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Spolecne;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Kdo velí startu téhle regaty, pro obrazovku i pro telefon.
/// </summary>
/// <param name="Jmeno">Zobrazované jméno velitele; <c>null</c>, když nikdo nevelí.</param>
/// <param name="JsemTo">
/// Velí ten, kdo se ptá? <b>Telefon se na tohle musí zeptat při každém
/// připojení</b> — bez toho by se startér, kterému velení mezitím někdo
/// převzal, o ztrátě nedozvěděl a dva hlavní by vznikli přesně tam, kde
/// je rozhodnutí z 28. 10. 2026 chtělo vyloučit.
/// </param>
public record VeleniDto(
    Guid? UzivatelId,
    string? Jmeno,
    DateTimeOffset? OdV,
    bool JsemTo,
    IReadOnlyList<PrevzetiDto> Historie)
{
    /// <summary>
    /// Kolik je na serveru. Telefon si podle toho převede časy v pořadí na
    /// své hodiny — jinak by „neozývá se" záviselo na tom, jak mu jdou.
    /// </summary>
    public DateTimeOffset Ted { get; init; }

    /// <summary>
    /// <b>Pořadí velení</b> (ST3-1): telefony, které se dnes u regaty ozvaly,
    /// podle role a při shodě podle toho, kdo byl přidán dřív. Prázdné,
    /// dokud se žádný neozval.
    /// </summary>
    public IReadOnlyList<ClenPoradiDto> Poradi { get; init; } = [];

    /// <summary>Co dělal zástupce, než se ten, kdo se ptá, zase ozval (ST3-7).</summary>
    public MezitimDto? Mezitim { get; init; }
}

/// <summary>Jeden telefon v pořadí velení.</summary>
public record ClenPoradiDto(
    Guid UzivatelId,
    string Jmeno,
    VrstvaVeleni Vrstva,
    DateTimeOffset OdV,
    DateTimeOffset PosledniZnameniV,
    DateTimeOffset? PrevzetiV,
    bool JsemTo);

/// <summary>
/// Karta po návratu velitele: kdo mezitím velel, co zapsal, co z toho
/// velitel přebil a čím.
/// </summary>
public record MezitimDto(string Kdo, IReadOnlyList<MezitimUkonDto> Ukony, IReadOnlyList<MezitimUkonDto> Moje);

/// <param name="Veta">Úkon slovy, například „odklad 3. rozjížďky na 14:10".</param>
/// <param name="Prebito">Přebil ho čas velitele?</param>
public record MezitimUkonDto(DateTimeOffset KdyV, string Veta, bool Prebito);

/// <summary>Rozjížďka, jejíž procedura nebo jízda běží na telefonu, který se hlásí.</summary>
public record BeziNaTelefonuVstup(int Cislo, DateTimeOffset StartV);

/// <summary>
/// Znamení „jedu".
/// </summary>
/// <param name="Bezi">
/// Co na telefonu běží bez přerušení. Vrátí-li se velitel po výpadku signálu
/// a zástupce mezitím tu proceduru odložil, platí velitelova.
/// </param>
/// <param name="Precteno">Velitel klepl na <i>Rozumím</i>: kartu, co dělal zástupce, už neukazovat.</param>
public record ZnameniVstup(BeziNaTelefonuVstup? Bezi = null, bool Precteno = false);

/// <param name="PredS">
/// Před kolika vteřinami to člověk klepl. Z fronty po výpadku signálu; vteřiny,
/// ne čas, aby nezáleželo na hodinách telefonu.
/// </param>
public record PrevzetiVeleniVstup(int PredS = 0);

/// <summary>Jedno převzetí velení: kdo, kdy a od koho.</summary>
public record PrevzetiDto(string Kdo, DateTimeOffset OdV, DateTimeOffset? DoV, string? Prevzal);

/// <summary>
/// <b>Velitelský čas: kdo drží start.</b>
///
/// <para>
/// Rozhodnuto Filipem 28. 10. 2026 (nález R19, bod 4): <b>slave o velení
/// aktivně požádá, server ho udělí</b>. Nedostane ho automaticky a nikdy
/// si ho nevezme sám — *„oba by to měli akceptovat"*, a žádost je ta
/// akceptace z jedné strany; ta druhá je v tom, že se o velení ví dopředu.
/// </para>
/// <para>
/// <b>Server je autorita, takže dva hlavní v datech nevzniknou.</b> Starý
/// hlavní se o ztrátě dozví při připojení; do té doby stejně nic
/// neodešle. Zbylé dvě cesty, které se zvažovaly, mají v R19 zapsáno,
/// proč neprošly.
/// </para>
/// </summary>
public class VeleniSprava(AppDbContext db, TimeProvider cas)
{
    /// <summary>Kdo velí teď — nebo <c>null</c>, když nikdo.</summary>
    public Task<Velitel?> NajdiAsync(int zavodId, CancellationToken ct) =>
        db.Velitele
            .Where(v => v.ZavodId == zavodId && v.DoV == null)
            .OrderByDescending(v => v.OdV)
            .FirstOrDefaultAsync(ct);

    /// <summary>
    /// Id toho, kdo velí teď. Zkratka pro pravidla u startu.
    /// <para>
    /// <b>Podle pořadí telefonů</b> (ST3). Dokud se dnes žádný neozval, platí
    /// poslední převzetí jako dřív — tak se chovají starší balíčky appky.
    /// </para>
    /// </summary>
    public async Task<Guid?> KdoVeliAsync(int zavodId, CancellationToken ct) =>
        await PoradiAsync(zavodId, ct) is { Count: > 0 } poradi
            ? PoradiVeleni.KdoVeli(poradi)?.UzivatelId
            : (await NajdiAsync(zavodId, ct))?.UzivatelId;

    /// <summary>
    /// Kdo velí pro úkon tohohle člověka. Velí-li on sám, je to on — i když
    /// pod ním stojí platné převzetí zástupce, který o něm ještě neví.
    /// </summary>
    public async Task<Guid?> KdoVeliProAsync(int zavodId, Guid? kdo, CancellationToken ct)
    {
        var poradi = await PoradiAsync(zavodId, ct);
        if (poradi.Count == 0) return (await NajdiAsync(zavodId, ct))?.UzivatelId;
        return kdo is { } ja && PoradiVeleni.Veli(poradi, ja) ? ja : PoradiVeleni.KdoVeli(poradi)?.UzivatelId;
    }

    /// <summary>
    /// Pořadí velení dneška: telefony, které se ozvaly, a jen ty, kdo u vody
    /// pořád něco smí. Odebraná role nebo odškrtnutý pomocník z něj vypadne hned.
    /// </summary>
    public async Task<IReadOnlyList<ClenVeleni>> PoradiAsync(int zavodId, CancellationToken ct)
    {
        var pulnoc = Praha.Pulnoc(Praha.Den(cas.GetUtcNow())).ToUniversalTime();
        var znameni = await db.ZnameniTelefonu.AsNoTracking()
            .Where(z => z.ZavodId == zavodId && z.PosledniV >= pulnoc)
            .Select(z => new
            {
                z.UzivatelId,
                z.PosledniV,
                Jmeno = db.Uzivatele.Where(u => u.Id == z.UzivatelId).Select(u => u.Zobrazovane).FirstOrDefault(),
            })
            .ToListAsync(ct);
        if (znameni.Count == 0) return [];

        var kdo = znameni.Select(z => z.UzivatelId).ToList();
        var serieId = await db.Zavody.Where(z => z.Id == zavodId).Select(z => z.SerieId).FirstAsync(ct);
        var role = await db.Opravneni.AsNoTracking()
            .Where(o => kdo.Contains(o.UzivatelId)
                        && (o.SerieId == null || o.SerieId == serieId)
                        && (o.ZavodId == null || o.ZavodId == zavodId))
            .Select(o => new { o.UzivatelId, o.Role, o.SerieId, o.ZavodId, o.UdelenoV })
            .ToListAsync(ct);
        var pomocnici = await db.Pomocnici.AsNoTracking()
            .Where(p => p.ZavodId == zavodId && p.DoV == null && kdo.Contains(p.UzivatelId))
            .Select(p => new { p.UzivatelId, p.OdV })
            .ToListAsync(ct);
        var prevzeti = await db.Velitele.AsNoTracking()
            .Where(v => v.ZavodId == zavodId && v.OdV >= pulnoc && kdo.Contains(v.UzivatelId))
            .GroupBy(v => v.UzivatelId)
            .Select(g => new { UzivatelId = g.Key, OdV = g.Max(v => v.OdV) })
            .ToListAsync(ct);

        var clenove = new List<ClenVeleni>();
        foreach (var z in znameni)
        {
            var vrstvy = role.Where(r => r.UzivatelId == z.UzivatelId)
                .Select(r => (Vrstva: VrstvaRole(r.Role, r.SerieId, r.ZavodId), Od: r.UdelenoV))
                .Concat(pomocnici.Where(p => p.UzivatelId == z.UzivatelId)
                    .Select(p => (Vrstva: (VrstvaVeleni?)VrstvaVeleni.Pomocnik, Od: p.OdV)))
                .Where(x => x.Vrstva is not null)
                .OrderBy(x => x.Vrstva).ThenBy(x => x.Od)
                .ToList();
            if (vrstvy.Count == 0) continue;
            clenove.Add(new ClenVeleni(
                z.UzivatelId, z.Jmeno ?? "neznámý", vrstvy[0].Vrstva!.Value, vrstvy[0].Od, z.PosledniV,
                prevzeti.FirstOrDefault(p => p.UzivatelId == z.UzivatelId)?.OdV));
        }
        return PoradiVeleni.Serad(clenove);
    }

    /// <summary>
    /// Do které vrstvy role patří. Rozhodčí a správce <b>ročníku</b> jsou
    /// rozhodčí, jako u práva k vodě. <b>Správce celého webu jen pořadatel</b>:
    /// roli má nejdéle ze všech, takže by jinak velel nad rozhodčím pokaždé,
    /// když obrazovku regaty otevře.
    /// </summary>
    private static VrstvaVeleni? VrstvaRole(Role role, int? serie, int? zavod) => role switch
    {
        Role.Rozhodci when zavod is null => VrstvaVeleni.Rozhodci,
        Role.Spravce when zavod is null && serie is not null => VrstvaVeleni.Rozhodci,
        Role.Organizator or Role.Spravce => VrstvaVeleni.Poradatel,
        _ => null,
    };

    /// <summary>
    /// <b>Telefon se ozval</b> (ST3-2). Volá ho znamení po patnácti vteřinách
    /// i každý úkon startu. Po minutě ticha je to návrat a drží se, odkdy
    /// dokdy telefon mlčel: úkony stisknuté v tom okně přebíjejí zástupcovy.
    /// </summary>
    public async Task OzviSeAsync(int zavodId, Guid kdo, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        if (!await JeDenRegatyAsync(zavodId, ted, ct)) return;

        await using (var transakce = await ZamekRegaty.ZacniAsync(db, ct))
        {
            // Znamení a úkon téhož telefonu chodí souběžně, proto vložení
            // s konfliktem a zámek řádku, ne „najdi, jinak přidej".
            var nove = await db.Database.ExecuteSqlAsync(
                $"""
                INSERT INTO "ZnameniTelefonu" ("ZavodId", "UzivatelId", "PosledniV")
                VALUES ({zavodId}, {kdo}, {ted}) ON CONFLICT ("ZavodId", "UzivatelId") DO NOTHING
                """, ct);
            if (nove == 0)
            {
                await db.Database.ExecuteSqlAsync(
                    $"""SELECT 1 FROM "ZnameniTelefonu" WHERE "ZavodId" = {zavodId} AND "UzivatelId" = {kdo} FOR UPDATE""", ct);
                var z = await db.ZnameniTelefonu.FirstAsync(x => x.ZavodId == zavodId && x.UzivatelId == kdo, ct);
                await db.Entry(z).ReloadAsync(ct);

                if (Praha.Den(z.PosledniV) != Praha.Den(ted))
                {
                    // Nový den není návrat: ve vícedenní regatě začíná pořadí znovu.
                    (z.OdmlkaOdV, z.NavratV, z.NectenoOdV) = (null, null, null);
                }
                else if (ted - z.PosledniV >= PoradiVeleni.Ticho)
                {
                    z.NectenoOdV ??= z.PosledniV;
                    z.OdmlkaOdV = z.PosledniV;
                    z.NavratV = ted;
                }
                if (ted > z.PosledniV) z.PosledniV = ted;
                await db.SaveChangesAsync(ct);
            }
            if (transakce is not null) await transakce.CommitAsync(ct);
        }

        await SrovnejDokladAsync(zavodId, ct);
    }

    /// <summary>
    /// Řada <see cref="Velitel"/> zůstává dokladem, kdo kdy velel (R19).
    /// Když velení přešlo samo — přišel někdo výš, velitel se vrátil —
    /// zapíše se to stejně jako převzetí klepnutím.
    /// </summary>
    private async Task SrovnejDokladAsync(int zavodId, CancellationToken ct)
    {
        if (PoradiVeleni.KdoVeli(await PoradiAsync(zavodId, ct)) is not { } velitel) return;
        if ((await NajdiAsync(zavodId, ct))?.UzivatelId == velitel.UzivatelId) return;

        await using var transakce = await ZamekRegaty.ZacniAsync(db, ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);
        // Pod zámkem znovu: druhý telefon to mohl zapsat mezitím.
        if (PoradiVeleni.KdoVeli(await PoradiAsync(zavodId, ct)) is { } ted
            && (await NajdiAsync(zavodId, ct))?.UzivatelId != ted.UzivatelId)
            await ZapisVeliteleAsync(zavodId, ted.UzivatelId, cas.GetUtcNow(), ct);
        if (transakce is not null) await transakce.CommitAsync(ct);
    }

    private async Task ZapisVeliteleAsync(int zavodId, Guid kdo, DateTimeOffset kdy, CancellationToken ct)
    {
        if (await NajdiAsync(zavodId, ct) is { } stavajici)
        {
            await db.Entry(stavajici).ReloadAsync(ct);
            stavajici.DoV = kdy;
            stavajici.PrevzalId = kdo;
        }
        db.Velitele.Add(new Velitel { ZavodId = zavodId, UzivatelId = kdo, OdV = kdy });
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Velitel klepl na <i>Rozumím</i> (ST3-7).</summary>
    public Task PrectenoAsync(int zavodId, Guid kdo, CancellationToken ct) =>
        db.ZnameniTelefonu.Where(z => z.ZavodId == zavodId && z.UzivatelId == kdo)
            .ExecuteUpdateAsync(s => s.SetProperty(z => z.NectenoOdV, (DateTimeOffset?)null), ct);

    private async Task<bool> JeDenRegatyAsync(int zavodId, DateTimeOffset ted, CancellationToken ct)
    {
        var den = await db.Zavody.Where(z => z.Id == zavodId)
            .Select(z => new { z.Datum, z.DatumKonce }).FirstAsync(ct);
        return KonecDne.JeDenRegaty(den.Datum, den.DatumKonce, ted, oknoBezi: false);
    }

    /// <summary>
    /// <b>Vrátí rozjížďku před úkony zástupce</b>, když velitel dělá úkon
    /// stisknutý během svého výpadku (ST3-6). Volá se pod zámkem regaty
    /// a neukládá — ukládá úkon, který po tom následuje.
    /// <para>
    /// Rozhoduje pořadí autorů, ne čas doručení. Úkon, který velitel klepl až
    /// po návratu, nepřebíjí nic: to už viděl, co zástupce udělal.
    /// </para>
    /// </summary>
    /// <param name="stiskV">Kdy velitel klepl; <c>null</c> = hlásí běžící proceduru.</param>
    /// <param name="beziStartV">Jen s tímhle časem startu před zástupcovým úkonem.</param>
    public async Task<bool> PrebijAsync(
        Rozjizdka rozjizdka, Guid kdo, DateTimeOffset? stiskV, DateTimeOffset? beziStartV, CancellationToken ct)
    {
        var z = await db.ZnameniTelefonu.AsNoTracking()
            .FirstOrDefaultAsync(x => x.ZavodId == rozjizdka.ZavodId && x.UzivatelId == kdo, ct);
        if (z is not { OdmlkaOdV: { } od, NavratV: { } navrat }) return false;
        if (stiskV is { } stisk && stisk >= navrat) return false;

        var poradi = await PoradiAsync(rozjizdka.ZavodId, ct);
        if (!PoradiVeleni.Veli(poradi, kdo)) return false;
        var nadeMnou = poradi.TakeWhile(c => c.UzivatelId != kdo).Select(c => c.UzivatelId).ToList();

        var zastupcova = await db.RazitkaStartu
            .Where(r => r.RozjizdkaId == rozjizdka.Id && r.PrebitoV == null && r.UzivatelId != kdo
                        && r.ZapsanoV > od && r.ZapsanoV <= navrat && !nadeMnou.Contains(r.UzivatelId))
            .OrderBy(r => r.Id)
            .ToListAsync(ct);
        if (zastupcova.Count == 0) return false;
        if (beziStartV is { } bezi
            && (zastupcova[0].PredStartV is not { } pred || (pred - bezi).Duration() > TimeSpan.FromSeconds(1)))
            return false;

        zastupcova[0].Vrat(rozjizdka);
        foreach (var r in zastupcova)
        {
            r.PrebitoV = cas.GetUtcNow();
            r.PrebilId = kdo;
        }
        return true;
    }

    /// <summary>
    /// <b>Na velitelově telefonu procedura běžela celou dobu</b> a zástupce ji
    /// mezitím posunul: platí velitelova. Do běžící procedury se čas jiného
    /// telefonu nevloží (Filip, 14. 12. 2026).
    /// </summary>
    public async Task VratBeziciAsync(int zavodId, Guid kdo, BeziNaTelefonuVstup bezi, CancellationToken ct)
    {
        await using var transakce = await ZamekRegaty.ZacniAsync(db, ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);
        var zavod = await db.Zavody.AsNoTracking().FirstAsync(z => z.Id == zavodId, ct);
        var rozjizdka = await db.Rozjizdky.FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == bezi.Cislo, ct);
        if (rozjizdka is null || zavod.VysledkyUznanoV is not null
            || Zapis.ProcNejdePrepsat(zavod.Stav, rozjizdka.StavVysledku) is not null)
            return;
        await db.Entry(rozjizdka).ReloadAsync(ct);
        if (!await PrebijAsync(rozjizdka, kdo, stiskV: null, bezi.StartV, ct)) return;

        var vysledky = await db.Vysledky.Where(v => v.RozjizdkaId == rozjizdka.Id && v.DojezdV != null).ToListAsync(ct);
        foreach (var v in vysledky) v.NamerenyCas = Zapis.NamerenyCas(rozjizdka.StartV, v.DojezdV!.Value);
        await db.SaveChangesAsync(ct);
        if (transakce is not null) await transakce.CommitAsync(ct);
    }

    /// <summary>Karta „co se dělo, než ses vrátil" (ST3-7), nebo <c>null</c>.</summary>
    private async Task<MezitimDto?> MezitimAsync(
        int zavodId, Guid ja, IReadOnlyList<ClenVeleni> poradi, CancellationToken ct)
    {
        var z = await db.ZnameniTelefonu.AsNoTracking()
            .FirstOrDefaultAsync(x => x.ZavodId == zavodId && x.UzivatelId == ja, ct);
        if (z is not { NectenoOdV: { } od, NavratV: { } navrat }) return null;

        // Jen ten, kdo je pode mnou: když mezitím velel někdo výš, nezastupoval mě.
        var podeMnou = poradi.SkipWhile(c => c.UzivatelId != ja).Skip(1).ToList();
        var ids = podeMnou.Select(c => c.UzivatelId).ToList();
        var veleli = await db.Velitele.AsNoTracking()
            .Where(v => v.ZavodId == zavodId && v.OdV > od && v.OdV <= navrat && ids.Contains(v.UzivatelId))
            .Select(v => v.UzivatelId).Distinct().ToListAsync(ct);
        if (veleli.Count == 0) return null;

        var razitka = await db.RazitkaStartu.AsNoTracking()
            .Where(r => r.Rozjizdka!.ZavodId == zavodId
                        && (veleli.Contains(r.UzivatelId) && r.ZapsanoV > od && r.ZapsanoV <= navrat
                            || r.UzivatelId == ja && r.KdyV > od && r.KdyV < navrat))
            .Select(r => new { r.UzivatelId, r.Druh, r.KdyV, r.StartV, r.PrebitoV, r.Rozjizdka!.Cislo })
            .ToListAsync(ct);
        var predcasne = await db.UkonyPredcasnehoStartu.AsNoTracking()
            .Where(u => u.Rozjizdka!.ZavodId == zavodId && veleli.Contains(u.ZapsalId)
                        && u.ZapsanoV > od && u.ZapsanoV <= navrat && u.VzatoZpetV == null)
            .Select(u => new { u.KdyV, u.Druh, Lod = u.Prihlaska!.Lod!.Nazev })
            .ToListAsync(ct);
        var tresty = await db.TrestyZaJizdy.AsNoTracking()
            .Where(t => t.Rozjizdka!.ZavodId == zavodId && veleli.Contains(t.UlozilId)
                        && t.UlozenoV > od && t.UlozenoV <= navrat)
            .Select(t => new { t.UlozenoV, t.Druh, Lod = t.Ucast!.Prihlaska!.Lod!.Nazev })
            .ToListAsync(ct);

        var ukony = razitka.Where(r => r.UzivatelId != ja)
            .Select(r => new MezitimUkonDto(r.KdyV, VetaRazitka(r.Druh, r.Cislo, r.StartV), r.PrebitoV is not null))
            .Concat(predcasne.Select(u => new MezitimUkonDto(u.KdyV, u.Druh switch
            {
                DruhPredcasnehoStartu.Ocs => $"OCS: {u.Lod}",
                DruhPredcasnehoStartu.PresCaru => $"přes čáru: {u.Lod}",
                _ => $"vrátila se za čáru: {u.Lod}",
            }, false)))
            .Concat(tresty.Select(t => new MezitimUkonDto(
                t.UlozenoV, $"trest {(t.Druh == DruhTrestu.Otacka360 ? "360°" : "720°")}: {t.Lod}", false)))
            .OrderBy(u => u.KdyV);

        return new MezitimDto(
            string.Join(" a ", podeMnou.Where(c => veleli.Contains(c.UzivatelId)).Select(c => c.Jmeno)),
            [.. ukony],
            [.. razitka.Where(r => r.UzivatelId == ja && r.PrebitoV is null).OrderBy(r => r.KdyV)
                .Select(r => new MezitimUkonDto(r.KdyV, VetaRazitka(r.Druh, r.Cislo, r.StartV), false))]);
    }

    private static string VetaRazitka(DruhRazitka druh, int cislo, DateTimeOffset? startV)
    {
        string Hodina(string tvar) => startV is { } s ? Praha.Cas(s).ToString(tvar) : "";
        return druh switch
        {
            DruhRazitka.Spustit => $"spuštění {cislo}. rozjížďky",
            DruhRazitka.Odlozit => $"odklad {cislo}. rozjížďky" + (startV is null ? "" : $" na {Hodina("HH:mm")}"),
            DruhRazitka.Odvolat => $"všeobecné odvolání {cislo}. rozjížďky",
            DruhRazitka.OpakovacDolu => $"opakovač dolů, {cislo}. rozjížďka",
            DruhRazitka.Start => $"start {cislo}. rozjížďky {Hodina("HH:mm:ss")}",
            _ => $"čas startu {cislo}. rozjížďky {Hodina("HH:mm")}",
        };
    }

    /// <summary>
    /// Velení a doklad o tom, jak se předávalo.
    /// <para>
    /// Historie se vydává celá a je krátká — na regatu připadá jedno dvě
    /// převzetí. Je to doklad pro spor, ne provozní údaj.
    /// </para>
    /// </summary>
    public async Task<VeleniDto> PohledAsync(int zavodId, Guid? kdoSePta, CancellationToken ct)
    {
        var rada = await db.Velitele
            .Where(v => v.ZavodId == zavodId)
            .OrderByDescending(v => v.OdV)
            .Select(v => new
            {
                v.UzivatelId, v.OdV, v.DoV, v.PrevzalId,
                Jmeno = db.Uzivatele.Where(u => u.Id == v.UzivatelId)
                    .Select(u => u.Zobrazovane).FirstOrDefault(),
                Prevzal = db.Uzivatele.Where(u => u.Id == v.PrevzalId)
                    .Select(u => u.Zobrazovane).FirstOrDefault(),
            })
            .ToListAsync(ct);

        var ted = rada.FirstOrDefault(v => v.DoV is null);
        var poradi = await PoradiAsync(zavodId, ct);
        // Podle pořadí, jakmile nějaké je; jinak poslední převzetí jako dřív.
        var velitel = poradi.Count > 0
            ? kdoSePta is { } kdo && PoradiVeleni.Veli(poradi, kdo)
                ? poradi.First(c => c.UzivatelId == kdo)
                : PoradiVeleni.KdoVeli(poradi)
            : null;
        var velitelId = poradi.Count > 0 ? velitel?.UzivatelId : ted?.UzivatelId;

        return new VeleniDto(
            velitelId,
            poradi.Count > 0 ? velitel?.Jmeno : ted?.Jmeno,
            velitelId is { } v0 && ted?.UzivatelId == v0 ? ted.OdV : null,
            velitelId is not null && velitelId == kdoSePta,
            [.. rada.Select(v => new PrevzetiDto(v.Jmeno ?? "neznámý", v.OdV, v.DoV, v.Prevzal))])
        {
            Ted = cas.GetUtcNow(),
            Poradi = [.. poradi.Select(c => new ClenPoradiDto(
                c.UzivatelId, c.Jmeno, c.Vrstva, c.OdV, c.PosledniZnameniV, c.PrevzetiV, c.UzivatelId == kdoSePta))],
            Mezitim = kdoSePta is { } ja ? await MezitimAsync(zavodId, ja, poradi, ct) : null,
        };
    }

    /// <summary>
    /// Převezme velení. Vrací text chyby, nebo <c>null</c>.
    /// <para>
    /// <b>Jde to kdykoliv, i uprostřed odpočtu.</b> Hlavní spadlý do vody
    /// tři minuty před startem je přesně ten případ, kvůli kterému to
    /// vzniklo — zakázat převzetí během procedury by znamenalo zakázat
    /// záchranu tam, kde je potřeba nejvíc.
    /// </para>
    /// <para>
    /// <b>Předchozí velitel se ukončí zápisem, ne smazáním.</b> Po
    /// převzetí musí zůstat doklad, kdo a kdy velení převzal.
    /// </para>
    /// </summary>
    /// <para>
    /// <b>Od ST3 jen zástupce a jen za mlčícího velitele</b> (Filip
    /// 14. 12. 2026): nikdo výš se nesmí minutu ozvat. Převzetí, které
    /// dorazilo pozdě a velitel se mezitím vrátil, se odmítne. Regata bez
    /// znamení (jen starší balíčky appky) se chová jako dřív.
    /// </para>
    /// <param name="pred">Jak dlouho před doručením to klepl.</param>
    public async Task<string?> PrevezmiAsync(
        int zavodId, Guid kdo, CancellationToken ct, TimeSpan pred = default)
    {
        var ted = cas.GetUtcNow();

        var poradi = await PoradiAsync(zavodId, ct);
        if (poradi.Any(c => c.UzivatelId == kdo))
        {
            if (PoradiVeleni.Veli(poradi, kdo)) return null;
            var kdy = pred > TimeSpan.Zero && pred < TimeSpan.FromDays(1) ? ted - pred : ted;
            if (PoradiVeleni.ProcNejdePrevzit(poradi, kdo, kdy) is { } zije) return zije;

            await using var transakce = await ZamekRegaty.ZacniAsync(db, ct);
            await ZamekRegaty.ZamkniAsync(db, zavodId, ct);
            await ZapisVeliteleAsync(zavodId, kdo, kdy, ct);
            if (transakce is not null) await transakce.CommitAsync(ct);
            return null;
        }

        var stavajici = await NajdiAsync(zavodId, ct);

        if (Veleni.ProcNejdePrevzit(stavajici?.UzivatelId, kdo) is { } nejde) return nejde;

        // <b>Jen ve dnech regaty</b> (konzilium nad rozcestníkem appky,
        // 9. 12. 2026, 8c). Rozhodčí ročníku smí k vodě na každé zastávce
        // kvůli zástupu za nemocného kolegu — a appka mu proto na loňské
        // nebo březnové regatě nabízela „velí X — převzít". Převzít start,
        // který se dnes nejede, nemá smysl, a velení by pak drželo
        // odklad a odvolání v rukou někoho, kdo u vody není. Okno je totéž
        // jako u spuštění procedury (`ZapisSprava.MimoDenRegaty`).
        if (!await JeDenRegatyAsync(zavodId, ted, ct)) return Veleni.MimoDenRegaty;

        if (stavajici is not null)
        {
            stavajici.DoV = ted;
            stavajici.PrevzalId = kdo;
        }

        db.Velitele.Add(new Velitel { ZavodId = zavodId, UzivatelId = kdo, OdV = ted });
        await db.SaveChangesAsync(ct);
        return null;
    }
}
