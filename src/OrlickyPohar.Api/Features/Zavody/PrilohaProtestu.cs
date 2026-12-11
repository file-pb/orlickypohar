using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Fotky;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Oponentura;

namespace OrlickyPohar.Api.Features.Zavody;

public enum DruhPrilohy
{
    Foto,
    Video,
    Zvuk,
}

/// <summary>
/// <b>Příloha k podanému protestu</b> — fotka, video nebo zvukový záznam
/// (Filip, 12. 12. 2026: *„k protestu pořídit nebo přidat fotky nebo videa
/// nebo nahrát záznam"*).
///
/// <para>
/// <b>Kdo ji vidí</b> (Filip, 12. 12. 2026): komise — rozhodčí a pořadatel
/// té regaty —, loď, která protest podala, a <b>protestovaná loď</b>. Obě
/// strany mají právo vidět důkazy před projednáním (ZPJ 63.6). Ostatní lodě
/// ani veřejný web nic. Přidávat a mazat smí jen podávající loď.
/// </para>
///
/// <para>
/// <b>Kdy</b>: od podání do rozhodnutí komise, i po konci protestní lhůty —
/// důkaz může přijít později. Stažený protest, rozhodnutý protest a uznaná
/// regata přílohy nepřijímají.
/// </para>
///
/// <para>
/// <b>Kudy soubor jde.</b> Fotka a zvuk přes API: fotka se přepočte do WebP
/// stejně jako ostatní (a přijde o polohu v EXIF), zvuk je malý a formát se
/// pozná z obsahu. <b>Video jde rovnou do R2</b> předpodepsanou adresou
/// (PUT) a API pak jen zkontroluje velikost: 100 MB by přes proxy Cloudflaru před
/// API narazilo na její strop těla požadavku a zbytečně by protékalo
/// serverem. Čte se vždycky krátkodobou podepsanou adresou, nikdy veřejnou.
/// </para>
/// </summary>
public class PrilohaProtestu
{
    public Guid Id { get; set; }

    public int PodaniId { get; set; }
    public PodaniProtestu? Podani { get; set; }

    public DruhPrilohy Druh { get; set; }

    /// <summary>MIME typ uloženého souboru.</summary>
    public required string Typ { get; set; }

    /// <summary>Klíč v úložišti, předpona <c>protesty/</c>.</summary>
    public required string Klic { get; set; }

    /// <summary>Zmenšenina u fotky, jinak <c>null</c>.</summary>
    public string? KlicNahledu { get; set; }

    public long Velikost { get; set; }

    /// <summary>Délka videa nebo záznamu, jak ji hlásí telefon.</summary>
    public int? Sekund { get; set; }

    public DateTimeOffset ZalozenoV { get; set; }

    /// <summary>
    /// Kdy soubor doopravdy leží v úložišti. <c>null</c> u videa, kterému
    /// byla vydaná adresa k nahrání a telefon ještě nepotvrdil, že dorazilo.
    /// </summary>
    public DateTimeOffset? NahranoV { get; set; }

    public int? PridalKlicId { get; set; }
    public KlicLodi? PridalKlic { get; set; }
    public Guid? PridalUcetId { get; set; }
}

/// <summary>
/// Příloha, jak ji vidí komise a obě strany protestu. Adresy jsou podepsané
/// a platí do <c>PlatiDo</c>; <c>null</c>, když úložiště podepisovat neumí.
/// </summary>
public record PrilohaProtestuDto(
    Guid Id,
    DruhPrilohy Druh,
    string Typ,
    long Velikost,
    int? Sekund,
    DateTimeOffset NahranoV,
    string? Adresa,
    string? Nahled,
    DateTimeOffset? PlatiDo);

/// <summary>Co telefon o videu ví, než ho začne nahrávat.</summary>
public record VideoKProtestuVstup(long Velikost, int Sekund, string Typ);

/// <summary>Kam video nahrát (PUT s hlavičkou <c>Content-Type</c> = <c>Typ</c>).</summary>
public record NahraniVideaDto(Guid Id, string Nahrat, string Typ, DateTimeOffset PlatiDo);

public record UkonPrilohy<T>(OdmitnutiProtestu Odmitnuti, string? Chyba, T? Data = default);

/// <summary>Limity a pravidla příloh. Čisté funkce.</summary>
public static class PrilohyProtestu
{
    public const int NejvicPriloh = 10;
    public const long NejvicVideo = 100L * 1024 * 1024;
    public const int NejvicSekundVidea = 60;
    public const int NejvicSekundZvuku = 5 * 60;

    /// <summary>Stejný strop jako hlasová odpověď v oponentuře.</summary>
    public const long NejvicZvuk = Dotazovani.NejvicBajtu;

    /// <summary>Jak dlouho platí adresa ke čtení. Stránka správy se načte znovu.</summary>
    public static readonly TimeSpan PlatnostCteni = TimeSpan.FromMinutes(15);

    /// <summary>Jak dlouho platí adresa k nahrání videa — i na pomalém signálu z mola.</summary>
    public static readonly TimeSpan PlatnostZapisu = TimeSpan.FromMinutes(30);

    /// <summary>
    /// Video bez potvrzení se do limitu počítá jen tak dlouho; potom ho
    /// úklid smaže (<see cref="UklidPrilohProtestu"/>).
    /// </summary>
    public static readonly TimeSpan NedokoncenePlati = TimeSpan.FromHours(1);

    /// <summary>Přílohy zmizí 30 dní po uznání regaty, stejně jako historie trati.</summary>
    public static readonly TimeSpan Retence = TimeSpan.FromDays(30);

    /// <summary>Úložiště bez podpisu by nedovolilo nahrát video ani nic přečíst.</summary>
    public const string Vypnuto = "Přílohy teď nejdou nahrát. Ukaž je rozhodčímu u stolu.";

    public static readonly IReadOnlyDictionary<string, string> TypyVidea = new Dictionary<string, string>
    {
        ["video/mp4"] = ".mp4",
        ["video/quicktime"] = ".mov",
    };

    public static string Klic(Guid id, string pripona) => $"protesty/{id:N}{pripona}";

    /// <summary>Proč k protestu nejde nic přidat ani smazat — nebo <c>null</c>.</summary>
    public static string? ProcNejdeMenit(bool stazeno, bool rozhodnuto, bool uznana)
    {
        if (stazeno) return "Protest je stažený. Přílohy už nejdou měnit.";
        if (uznana) return "Výsledky regaty jsou uznané. Přílohy už nejdou měnit.";
        if (rozhodnuto) return "Komise už rozhodla. Přílohy už nejdou měnit.";
        return null;
    }

    public static string? ProcNejdePocet(int uz) =>
        uz >= NejvicPriloh ? $"K protestu jde přidat nejvýš {NejvicPriloh} příloh." : null;

    public static string? ProcNejdeVideo(long velikost, int sekund, string? typ)
    {
        if (typ is null || !TypyVidea.ContainsKey(typ)) return "Video musí být MP4 nebo MOV.";
        if (velikost <= 0) return "Video je prázdné.";
        if (velikost > NejvicVideo) return $"Video může mít nejvýš {NejvicVideo / 1024 / 1024} MB.";
        if (sekund <= 0) return "Chybí délka videa.";
        if (sekund > NejvicSekundVidea) return $"Video může mít nejvýš {NejvicSekundVidea} s. Zkrať ho.";
        return null;
    }

    public static string? ProcNejdeZvuk(long velikost, int? sekund)
    {
        if (velikost <= 0) return "Záznam je prázdný.";
        if (velikost > NejvicZvuk) return $"Záznam může mít nejvýš {NejvicZvuk / 1024 / 1024} MB.";
        if (sekund is not > 0) return "Chybí délka záznamu.";
        if (sekund > NejvicSekundZvuku) return $"Záznam může mít nejvýš {NejvicSekundZvuku / 60} min.";
        return null;
    }

    public static string? ProcNejdeFoto(long velikost)
    {
        if (velikost <= 0) return "Fotka je prázdná.";
        if (velikost > Nahravani.NejvicBajtu)
            return $"Fotka může mít nejvýš {Nahravani.NejvicBajtu / 1024 / 1024} MB.";
        return null;
    }

    /// <summary>Hlavička uložených příloh: nikde po cestě necachovat.</summary>
    public const string Cache = "private, no-store";
}

public partial class PodaniProtestuSprava
{
    /// <summary>
    /// Najde vlastní protest telefonu a řekne, jestli se u něj smí měnit
    /// přílohy. Cizí protest je 403 — i pro protestovanou loď, která přílohy
    /// jen čte.
    /// </summary>
    private async Task<(OdmitnutiProtestu Odmitnuti, string? Chyba, PodaniProtestu? Podani)> VlastniAsync(
        KlicLodi klic, string serie, string zavod, int id, CancellationToken ct)
    {
        var (nalezeno, k) = await KontextAsync(klic, serie, zavod, ct);
        if (!nalezeno) return (OdmitnutiProtestu.Nenalezeno, "Taková regata není.", null);
        if (k is null)
            return (OdmitnutiProtestu.CiziLod, "Tenhle telefon na téhle regatě za žádnou loď nejede.", null);
        // Vypnuté protesty (12. 12. 2026) schovají i přílohy: přidat ani
        // smazat nejde, po zapnutí jsou zpátky beze změny.
        if (k.Vypnute) return (OdmitnutiProtestu.Stav, Protesty.Vypnute, null);

        var podani = await db.PodaniProtestu
            .FirstOrDefaultAsync(p => p.Id == id && p.Rozjizdka!.ZavodId == k.ZavodId, ct);
        if (podani is null) return (OdmitnutiProtestu.Nenalezeno, "Takový protest u téhle regaty není.", null);
        if (podani.ProtestujiciPrihlaskaId != k.Ucast.PrihlaskaId)
            return (OdmitnutiProtestu.CiziLod, "Přílohy přidává jen loď, která protest podala.", null);

        var rozhodnuto = (await PodaniAsync(k.ZavodId, ct)).Single(p => p.Id == id).Rozhodnuto;
        if (PrilohyProtestu.ProcNejdeMenit(podani.StazenoV is not null, rozhodnuto, k.Uznana) is { } proc)
            return (OdmitnutiProtestu.Stav, proc, null);

        return (OdmitnutiProtestu.Nic, null, podani);
    }

    private Task<int> PocetAsync(int podaniId, CancellationToken ct)
    {
        var hranice = cas.GetUtcNow() - PrilohyProtestu.NedokoncenePlati;
        return db.PrilohyProtestu.CountAsync(
            p => p.PodaniId == podaniId && (p.NahranoV != null || p.ZalozenoV > hranice), ct);
    }

    /// <summary>
    /// Fotka nebo zvukový záznam přes API. Fotka se přepočte do WebP,
    /// u zvuku se typ pozná z obsahu.
    /// </summary>
    public async Task<UkonPrilohy<PrilohaProtestuDto>> PridejSouborAsync(
        KlicLodi klic, string serie, string zavod, int id, DruhPrilohy druh, byte[] data, int? sekund,
        CancellationToken ct)
    {
        if (uloziste is not { Pripraveno: true })
            return new(OdmitnutiProtestu.Nedostupne, PrilohyProtestu.Vypnuto);

        var (odmitnuti, chyba, podani) = await VlastniAsync(klic, serie, zavod, id, ct);
        if (podani is null) return new(odmitnuti, chyba);
        if (PrilohyProtestu.ProcNejdePocet(await PocetAsync(podani.Id, ct)) is { } plno)
            return new(OdmitnutiProtestu.Vstup, plno);

        var priloha = new PrilohaProtestu
        {
            Id = Guid.CreateVersion7(),
            PodaniId = podani.Id,
            Druh = druh,
            Typ = "",
            Klic = "",
            ZalozenoV = cas.GetUtcNow(),
            NahranoV = cas.GetUtcNow(),
            PridalKlicId = klic.Id,
            PridalUcetId = klic.DrzitelUcetId,
        };

        var soubory = new List<(string Klic, byte[] Data, string Typ)>();
        switch (druh)
        {
            case DruhPrilohy.Foto:
            {
                if (PrilohyProtestu.ProcNejdeFoto(data.LongLength) is { } proc)
                    return new(OdmitnutiProtestu.Vstup, proc);
                using var vstup = new MemoryStream(data);
                var (varianty, chybaFotky) = await Zpracovani.ZpracujAsync(vstup, ct);
                if (varianty is null) return new(OdmitnutiProtestu.Vstup, chybaFotky);
                priloha.Typ = "image/webp";
                priloha.Klic = PrilohyProtestu.Klic(priloha.Id, $"-{Nahravani.SirkaVelke}.webp");
                priloha.KlicNahledu = PrilohyProtestu.Klic(priloha.Id, $"-{Nahravani.SirkaNahledu}.webp");
                priloha.Velikost = varianty.Velky.LongLength;
                soubory.Add((priloha.Klic, varianty.Velky, priloha.Typ));
                soubory.Add((priloha.KlicNahledu, varianty.Nahled, priloha.Typ));
                break;
            }
            case DruhPrilohy.Zvuk:
            {
                if (PrilohyProtestu.ProcNejdeZvuk(data.LongLength, sekund) is { } proc)
                    return new(OdmitnutiProtestu.Vstup, proc);
                if (Dotazovani.PoznejZvuk(data) is not { } typ)
                    return new(OdmitnutiProtestu.Vstup, "Záznam nemá rozpoznatelný zvukový formát.");
                priloha.Typ = typ;
                priloha.Klic = PrilohyProtestu.Klic(priloha.Id, Dotazovani.Pripona(typ));
                priloha.Velikost = data.LongLength;
                priloha.Sekund = sekund;
                soubory.Add((priloha.Klic, data, typ));
                break;
            }
            default:
                return new(OdmitnutiProtestu.Vstup, "Video se nahrává zvlášť, rovnou do úložiště.");
        }

        // Nejdřív soubor, pak záznam — stejně jako hlasová odpověď v oponentuře.
        foreach (var s in soubory)
            await uloziste.UlozAsync(s.Klic, s.Data, s.Typ, ct, PrilohyProtestu.Cache);

        try
        {
            db.PrilohyProtestu.Add(priloha);
            await db.SaveChangesAsync(ct);
        }
        catch
        {
            foreach (var s in soubory)
            {
                try { await uloziste.SmazAsync(s.Klic, ct); }
                catch (Exception e) when (e is not OperationCanceledException) { /* zůstane, uklidí se ručně */ }
            }
            throw;
        }

        return new(OdmitnutiProtestu.Nic, null, Dto(priloha));
    }

    /// <summary>
    /// Video: první krok. Zkontroluje limity podle toho, co telefon hlásí,
    /// založí záznam a vydá podepsanou adresu k nahrání do úložiště.
    /// </summary>
    public async Task<UkonPrilohy<NahraniVideaDto>> ZalozVideoAsync(
        KlicLodi klic, string serie, string zavod, int id, VideoKProtestuVstup vstup, CancellationToken ct)
    {
        if (uloziste is not { Pripraveno: true })
            return new(OdmitnutiProtestu.Nedostupne, PrilohyProtestu.Vypnuto);

        var (odmitnuti, chyba, podani) = await VlastniAsync(klic, serie, zavod, id, ct);
        if (podani is null) return new(odmitnuti, chyba);
        if (PrilohyProtestu.ProcNejdeVideo(vstup.Velikost, vstup.Sekund, vstup.Typ) is { } proc)
            return new(OdmitnutiProtestu.Vstup, proc);
        if (PrilohyProtestu.ProcNejdePocet(await PocetAsync(podani.Id, ct)) is { } plno)
            return new(OdmitnutiProtestu.Vstup, plno);

        var priloha = new PrilohaProtestu
        {
            Id = Guid.CreateVersion7(),
            PodaniId = podani.Id,
            Druh = DruhPrilohy.Video,
            Typ = vstup.Typ,
            Velikost = vstup.Velikost,
            Sekund = vstup.Sekund,
            ZalozenoV = cas.GetUtcNow(),
            PridalKlicId = klic.Id,
            PridalUcetId = klic.DrzitelUcetId,
            Klic = "",
        };
        priloha.Klic = PrilohyProtestu.Klic(priloha.Id, PrilohyProtestu.TypyVidea[vstup.Typ]);

        if (uloziste.AdresaKZapisu(priloha.Klic, vstup.Typ, PrilohyProtestu.PlatnostZapisu) is not { } adresa)
            return new(OdmitnutiProtestu.Nedostupne, PrilohyProtestu.Vypnuto);

        db.PrilohyProtestu.Add(priloha);
        await db.SaveChangesAsync(ct);
        return new(OdmitnutiProtestu.Nic, null, new NahraniVideaDto(
            priloha.Id, adresa, vstup.Typ, cas.GetUtcNow() + PrilohyProtestu.PlatnostZapisu));
    }

    /// <summary>
    /// Video: druhý krok. Telefon řekne, že nahrál; API se podívá do úložiště,
    /// jestli tam soubor je a jestli nepřerostl limit. Podepsaná adresa PUT
    /// velikost hlídat neumí, proto až tady.
    /// </summary>
    public async Task<UkonPrilohy<PrilohaProtestuDto>> DokonciVideoAsync(
        KlicLodi klic, string serie, string zavod, int id, Guid prilohaId, CancellationToken ct)
    {
        if (uloziste is not { Pripraveno: true })
            return new(OdmitnutiProtestu.Nedostupne, PrilohyProtestu.Vypnuto);

        var (odmitnuti, chyba, podani) = await VlastniAsync(klic, serie, zavod, id, ct);
        if (podani is null) return new(odmitnuti, chyba);

        var priloha = await db.PrilohyProtestu
            .FirstOrDefaultAsync(p => p.Id == prilohaId && p.PodaniId == podani.Id, ct);
        if (priloha is null) return new(OdmitnutiProtestu.Nenalezeno, "Taková příloha u protestu není.");
        if (priloha.NahranoV is not null) return new(OdmitnutiProtestu.Nic, null, Dto(priloha));

        if (await uloziste.VelikostAsync(priloha.Klic, ct) is not { } velikost)
            return new(OdmitnutiProtestu.Stav, "Video do úložiště nedorazilo. Zkus ho nahrát znovu.");

        if (velikost > PrilohyProtestu.NejvicVideo)
        {
            db.PrilohyProtestu.Remove(priloha);
            Uklid.Zarad(db, [priloha.Klic], cas.GetUtcNow());
            await db.SaveChangesAsync(ct);
            return new(OdmitnutiProtestu.Vstup,
                $"Video může mít nejvýš {PrilohyProtestu.NejvicVideo / 1024 / 1024} MB.");
        }

        priloha.Velikost = velikost;
        priloha.NahranoV = cas.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return new(OdmitnutiProtestu.Nic, null, Dto(priloha));
    }

    /// <summary>
    /// Smaže vlastní přílohu. Soubor jde <b>v téže transakci</b> do fronty
    /// úklidu, takže zaškobrtnutí R2 ho v bucketu nezapomene.
    /// </summary>
    public async Task<UkonPrilohy<bool>> SmazPrilohuAsync(
        KlicLodi klic, string serie, string zavod, int id, Guid prilohaId, CancellationToken ct)
    {
        var (odmitnuti, chyba, podani) = await VlastniAsync(klic, serie, zavod, id, ct);
        if (podani is null) return new(odmitnuti, chyba);

        var priloha = await db.PrilohyProtestu
            .FirstOrDefaultAsync(p => p.Id == prilohaId && p.PodaniId == podani.Id, ct);
        if (priloha is null) return new(OdmitnutiProtestu.Nenalezeno, "Taková příloha u protestu není.");

        db.PrilohyProtestu.Remove(priloha);
        Uklid.Zarad(db, Klice(priloha), cas.GetUtcNow());
        await db.SaveChangesAsync(ct);
        return new(OdmitnutiProtestu.Nic, null, true);
    }

    /// <summary>
    /// Doplní k protestům jejich nahrané přílohy s podepsanými adresami.
    /// <b>Volá se jen pro ty, kdo je smějí vidět</b> — komisi a obě strany
    /// protestu; o tom rozhoduje volající.
    /// </summary>
    public async Task<List<PodaniProtestuDto>> SPrilohamiAsync(
        IReadOnlyList<PodaniProtestuDto> podani, CancellationToken ct)
    {
        if (podani.Count == 0) return [];
        var ids = podani.Select(p => p.Id).ToList();
        var prilohy = (await db.PrilohyProtestu
                .AsNoTracking()
                .Where(p => ids.Contains(p.PodaniId) && p.NahranoV != null)
                .OrderBy(p => p.NahranoV).ThenBy(p => p.Id)
                .ToListAsync(ct))
            .ToLookup(p => p.PodaniId);

        return [.. podani.Select(p => p with { Prilohy = [.. prilohy[p.Id].Select(Dto)] })];
    }

    private PrilohaProtestuDto Dto(PrilohaProtestu p)
    {
        var platnost = PrilohyProtestu.PlatnostCteni;
        var adresa = uloziste?.AdresaKeCteni(p.Klic, platnost);
        var nahled = p.KlicNahledu is { } k ? uloziste?.AdresaKeCteni(k, platnost) : null;
        return new PrilohaProtestuDto(
            p.Id, p.Druh, p.Typ, p.Velikost, p.Sekund, p.NahranoV ?? p.ZalozenoV,
            adresa, nahled, adresa is null ? null : cas.GetUtcNow() + platnost);
    }

    public static IEnumerable<string> Klice(PrilohaProtestu p) =>
        p.KlicNahledu is { } n ? [p.Klic, n] : [p.Klic];
}

/// <summary>
/// Jednou denně smaže přílohy protestů u regat uznaných před víc než
/// <see cref="PrilohyProtestu.Retence"/> a videa, jejichž nahrání nikdo
/// nepotvrdil, a vyprázdní frontu úklidu souborů.
///
/// <para>
/// <b>Proč 30 dní po uznání</b> (zadání 12. 12. 2026): stejná lhůta jako
/// u historie trati — chyba po uznání má na důkazy čas, potom už je nikdo
/// nepotřebuje a jsou to cizí fotky a hlasy.
/// </para>
///
/// <para>
/// <b>Zapíná se proměnnou <c>Protesty__Uklid=true</c></b>, jen v nasazení.
/// Jedna replika; běžela-li by dvakrát, podruhé nenajde co mazat. Až
/// přibude druhá replika, patří sem zámek — jako u ostatních úklidů.
/// </para>
/// </summary>
public class UklidPrilohProtestu(
    IServiceScopeFactory sluzby, TimeProvider cas, ILogger<UklidPrilohProtestu> log)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var takt = new PeriodicTimer(TimeSpan.FromDays(1), cas);
        do
        {
            try
            {
                await using var scope = sluzby.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var pocet = await UklidAsync(db, cas.GetUtcNow(), stop);
                if (pocet > 0) log.LogInformation("Úklid příloh protestů: {Pocet} příloh", pocet);
                await Uklid.VyprazdniAsync(db, scope.ServiceProvider.GetRequiredService<IUloziste>(), log, stop);
            }
            catch (Exception e) when (e is not OperationCanceledException || !stop.IsCancellationRequested)
            {
                log.LogWarning(e, "Úklid příloh protestů se nepovedl");
            }
        } while (await takt.WaitForNextTickAsync(stop));
    }

    /// <summary>
    /// Zařadí soubory do fronty úklidu a smaže záznamy. Vrací počet příloh.
    /// </summary>
    public static async Task<int> UklidAsync(AppDbContext db, DateTimeOffset ted, CancellationToken ct)
    {
        var poRetenci = ted - PrilohyProtestu.Retence;
        var nedokoncene = ted - TimeSpan.FromDays(1);

        var stare = await db.PrilohyProtestu
            .Where(p => (p.Podani!.Rozjizdka!.Zavod!.VysledkyUznanoV != null
                         && p.Podani.Rozjizdka.Zavod.VysledkyUznanoV <= poRetenci)
                        || (p.NahranoV == null && p.ZalozenoV < nedokoncene))
            .ToListAsync(ct);
        if (stare.Count == 0) return 0;

        Uklid.Zarad(db, stare.SelectMany(PodaniProtestuSprava.Klice), ted);
        db.PrilohyProtestu.RemoveRange(stare);
        await db.SaveChangesAsync(ct);
        return stare.Count;
    }
}
