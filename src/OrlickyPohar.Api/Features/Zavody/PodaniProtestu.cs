using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Fotky;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// <b>Podaný protest</b> — posádka z telefonu (Filip, 11. 12. 2026).
///
/// <para>
/// Je to <b>podání, ne rozhodnutí</b>. Výsledek lodi mění dál jen rozhodčí
/// zápisem rozhodnutí (<see cref="ProtestVstup"/>); tenhle záznam mu jen
/// řekne, o kterých lodích se jedná, aby je ve formuláři rozhodnutí neměl
/// hledat v celém poli. Proto se podání a rozhodnutí neprovazují klíčem:
/// komise smí rozhodnout i o lodi, na kterou nikdo neprotestoval (ZPJ 60.3),
/// a podání bez rozhodnutí je taky výsledek — „zamítnuto" se do výsledků
/// nepíše.
/// </para>
///
/// <para>
/// <b>Za loď, ne za člověka.</b> Protestuje loď (ZPJ 60.1), a telefon se
/// k lodi prokazuje klíčem — tím, kterým vysílá. Kdo konkrétně klepl, se
/// zapíše (klíč a jeho účet, pokud nějaký má), ale o tom, za koho protest
/// je, rozhoduje přihláška lodi na regatě.
/// </para>
///
/// <para>
/// <b>Lodě, na které se protestuje, jsou pole přihlášek</b>, ne vazební
/// tabulka. Čte se vždycky celé podání naráz a přihlášky do ročníku se
/// nepřečíslovávají; vazební tabulka by přidala tři indexy kvůli dotazu,
/// který nikdo neklade.
/// </para>
/// </summary>
public class PodaniProtestu
{
    public int Id { get; set; }

    public int RozjizdkaId { get; set; }
    public Rozjizdka? Rozjizdka { get; set; }

    /// <summary>Přihláška lodi, která protestuje.</summary>
    public int ProtestujiciPrihlaskaId { get; set; }
    public Prihlaska? Protestujici { get; set; }

    /// <summary>Přihlášky lodí, na které se protestuje. Aspoň jedna.</summary>
    public int[] ProtiPrihlaskam { get; set; } = [];

    /// <summary>
    /// Co se stalo — pravidlo, incident, svědek. Nepovinné a krátké: je to
    /// poznámka pro komisi, ne protestní formulář.
    /// </summary>
    public string? Popis { get; set; }

    public DateTimeOffset PodanoV { get; set; }

    /// <summary>Klíč telefonu, který protest poslal.</summary>
    public int? PodalKlicId { get; set; }
    public KlicLodi? PodalKlic { get; set; }

    /// <summary>Účet držitele klíče v okamžiku podání, pokud nějaký měl.</summary>
    public Guid? PodalUcetId { get; set; }

    /// <summary>
    /// Kdy posádka protest stáhla. <b>Nemaže se</b>: komise má vidět, že
    /// protest byl a že ho loď vzala zpátky (ZPJ 63.1 mluví o stažení
    /// s jejím souhlasem — tady se jen eviduje, co posádka udělala).
    /// </summary>
    public DateTimeOffset? StazenoV { get; set; }

    /// <summary>
    /// <b>Loď žádá zproštění viny</b> podle ZPJ 43.1(a) (R13, Filip
    /// 11. 12. 2026): jiná loď ji vytlačila, a co přitom sama porušila,
    /// porušila kvůli ní — typicky uhnula od bóje nebo mimo start. Komise
    /// to uvidí u podání a v rozhodnutí má volbu „zproštěna".
    /// </summary>
    public bool ZadaZprosteni { get; set; }
}

/// <summary>Loď, jak ji posádka pozná na vodě: jméno a číslo na plachtě.</summary>
public record LodKProtestuDto(int PrihlaskaId, string Lod, string? CisloPlachty);

/// <summary>Jeden podaný protest, jak ho vidí posádka i rozhodčí.</summary>
public record PodaniProtestuDto(
    int Id,
    int Rozjizdka,
    LodKProtestuDto Protestujici,
    IReadOnlyList<LodKProtestuDto> Proti,
    string? Popis,
    DateTimeOffset PodanoV,
    DateTimeOffset? StazenoV,
    /// <summary>
    /// Komise už u některé z lodí zapsala rozhodnutí po podání — stáhnout
    /// to pak nejde.
    /// </summary>
    bool Rozhodnuto,
    /// <summary>
    /// Přílohy (12. 12. 2026). Vyplněné jen tomu, kdo je smí vidět — komisi
    /// a oběma stranám protestu; jinak <c>null</c>. Aditivně.
    /// </summary>
    IReadOnlyList<PrilohaProtestuDto>? Prilohy = null,
    /// <summary>Protestující loď žádá zproštění viny podle ZPJ 43.1(a). Aditivně.</summary>
    bool ZadaZprosteni = false);

/// <summary>Dojetá rozjížďka, jak ji vidí posádka, která chce protestovat.</summary>
public record RozjizdkaKProtestuDto(
    int Cislo,
    /// <summary>Konec protestní lhůty (ZPJ 60.3(b)); <c>null</c>, když se nedá spočítat.</summary>
    DateTimeOffset? LhutaDo,
    bool LzePodat,
    /// <summary>Proč podat nejde, jednou větou. <c>null</c>, když jde.</summary>
    string? ProcNe,
    /// <summary>Lodě s výsledkem v té rozjížďce, bez té vlastní.</summary>
    IReadOnlyList<LodKProtestuDto> Lode);

/// <summary>Všechno, co telefon potřebuje k podání protestu, jedním dotazem.</summary>
public record ProtestyLodiDto(
    string Serie,
    string Zavod,
    LodKProtestuDto Lod,
    IReadOnlyList<RozjizdkaKProtestuDto> Rozjizdky,
    IReadOnlyList<PodaniProtestuDto> Podane,
    /// <summary>
    /// <b>Protesty proti téhle lodi</b> (Filip, 11. 12. 2026): posádka má
    /// vědět, že ji čeká projednání. Jen nestažené a nerozhodnuté — i po
    /// konci lhůty, dokud komise nerozhodne. Aditivně.
    /// </summary>
    IReadOnlyList<PodaniProtestuDto>? ProtiMne = null,
    /// <summary>
    /// <b>Vede regata protesty?</b> (Filip, 12. 12. 2026). Vypnuté vrací
    /// prázdné seznamy, takže i starší appka kartu protestu neukáže; tenhle
    /// příznak to jen říká nahlas. Aditivně, výchozí zapnuto.
    /// </summary>
    bool ProtestyZapnute = true);

/// <summary>Co posádka podává.</summary>
public record PodaniProtestuVstup(
    int Rozjizdka, IReadOnlyList<int> Proti, string? Popis = null,
    /// <summary>Vytlačili nás — žádáme zproštění viny (ZPJ 43.1(a)). Aditivně.</summary>
    bool ZadaZprosteni = false);

/// <summary>Jak dopadl úkon posádky. HTTP kód z něj skládá endpoint.</summary>
public enum OdmitnutiProtestu
{
    Nic = 0,
    Nenalezeno,
    /// <summary>Telefon nejede za loď, která je na téhle regatě (403).</summary>
    CiziLod,
    /// <summary>Stav rozjížďky nebo regaty to nedovolí (409).</summary>
    Stav,
    /// <summary>Chyba ve vstupu (400).</summary>
    Vstup,
    /// <summary>Úložiště souborů není nastavené (503).</summary>
    Nedostupne,
}

public record VysledekProtestu(OdmitnutiProtestu Odmitnuti, string? Chyba, PodaniProtestuDto? Podani = null)
{
    public static VysledekProtestu Ok(PodaniProtestuDto p) => new(OdmitnutiProtestu.Nic, null, p);
}

/// <param name="uloziste">
/// Kvůli přílohám (12. 12. 2026). Nepovinné, aby čisté podání nepotřebovalo
/// úložiště — testy podání ho nedávají.
/// </param>
public partial class PodaniProtestuSprava(AppDbContext db, TimeProvider cas, IUloziste? uloziste = null)
{
    /// <summary>Delší popis komise u stolu stejně nepřečte.</summary>
    public const int MaxPopis = 300;

    private sealed record Kontext(int ZavodId, string Serie, string Zavod, bool Uznana, Ucast Ucast, bool Vypnute);

    /// <summary>
    /// Najde regatu a přihlášku lodi, za kterou telefon jede. <c>null</c>
    /// v <c>Ucast</c> znamená cizí loď.
    /// <para>
    /// <b>Klíč na regatu platí jen pro svou regatu.</b> Půjčená loď může
    /// být na jiné regatě s jinou posádkou; telefon, který za ni dnes
    /// vysílá, za ni jinde protestovat nemá.
    /// </para>
    /// </summary>
    private async Task<(bool Nalezeno, Kontext? Kontext)> KontextAsync(
        KlicLodi klic, string serie, string zavod, CancellationToken ct)
    {
        var z = await db.Zavody
            .Where(x => x.Serie!.Slug == serie && x.Slug == zavod)
            .Select(x => new { x.Id, x.VysledkyUznanoV, x.ProtestyVypnute })
            .FirstOrDefaultAsync(ct);
        if (z is null) return (false, null);
        if (klic.ZavodId is { } jen && jen != z.Id) return (true, null);

        var ucast = await db.Ucasti
            .Include(u => u.Prihlaska!).ThenInclude(p => p.Lod)
            .FirstOrDefaultAsync(u => u.ZavodId == z.Id && u.Prihlaska!.LodId == klic.LodId, ct);
        return ucast is null
            ? (true, null)
            : (true, new Kontext(z.Id, serie, zavod, z.VysledkyUznanoV is not null, ucast, z.ProtestyVypnute));
    }

    /// <summary>Co telefon u regaty uvidí: dojeté rozjížďky, lhůty, lodě a vlastní podání.</summary>
    public async Task<(OdmitnutiProtestu Odmitnuti, ProtestyLodiDto? Data)> PrehledAsync(
        KlicLodi klic, string serie, string zavod, CancellationToken ct)
    {
        var (nalezeno, k) = await KontextAsync(klic, serie, zavod, ct);
        if (!nalezeno) return (OdmitnutiProtestu.Nenalezeno, null);
        if (k is null) return (OdmitnutiProtestu.CiziLod, null);

        // Vypnuté protesty: prázdno, ne 404. Telefon pozná, že je regata
        // vidí a jen je nevede — a starší appka podle prázdna kartu schová.
        if (k.Vypnute)
            return (OdmitnutiProtestu.Nic, new ProtestyLodiDto(
                k.Serie, k.Zavod, Lod(k.Ucast.Prihlaska!), [], [], [], ProtestyZapnute: false));

        var ted = cas.GetUtcNow();
        var rozjizdky = await db.Rozjizdky
            .Where(r => r.ZavodId == k.ZavodId && r.Stav == StavRozjizdky.Dokoncena)
            .OrderBy(r => r.Cislo)
            .ToListAsync(ct);
        var lode = await LodeRozjizdekAsync(k.ZavodId, ct);

        var vystup = new List<RozjizdkaKProtestuDto>();
        foreach (var r in rozjizdky)
        {
            var (limit, proc) = await LhutaAsync(r, k.Uznana, ted, ct);
            vystup.Add(new RozjizdkaKProtestuDto(
                r.Cislo, limit, proc is null, proc,
                [.. lode[r.Id].Where(l => l.PrihlaskaId != k.Ucast.PrihlaskaId)]));
        }

        var vsechna = await PodaniAsync(k.ZavodId, ct);
        var moje = k.Ucast.PrihlaskaId;
        // Přílohy vidí obě strany protestu (Filip, 12. 12. 2026, ZPJ 63.6),
        // třetí loď ne: doplňují se až po výběru vlastních a protiMne.
        var podane = await SPrilohamiAsync(
            [.. vsechna.Where(p => p.Protestujici.PrihlaskaId == moje)], ct);
        var protiMne = await SPrilohamiAsync(
            [.. vsechna.Where(p => p.StazenoV is null && !p.Rozhodnuto && p.Proti.Any(l => l.PrihlaskaId == moje))],
            ct);

        return (OdmitnutiProtestu.Nic, new ProtestyLodiDto(
            k.Serie, k.Zavod, Lod(k.Ucast.Prihlaska!), vystup, podane, protiMne));
    }

    /// <summary>Posádka podá protest. Jen v protestní lhůtě a jen za svou loď.</summary>
    public async Task<VysledekProtestu> PodejAsync(
        KlicLodi klic, string serie, string zavod, PodaniProtestuVstup vstup, CancellationToken ct)
    {
        var (nalezeno, k) = await KontextAsync(klic, serie, zavod, ct);
        if (!nalezeno) return new(OdmitnutiProtestu.Nenalezeno, "Taková regata není.");
        if (k is null)
            return new(OdmitnutiProtestu.CiziLod, "Tenhle telefon na téhle regatě za žádnou loď nejede.");
        if (k.Vypnute) return new(OdmitnutiProtestu.Stav, Protesty.Vypnute);

        var rozjizdka = await db.Rozjizdky
            .FirstOrDefaultAsync(r => r.ZavodId == k.ZavodId && r.Cislo == vstup.Rozjizdka, ct);
        if (rozjizdka is null) return new(OdmitnutiProtestu.Nenalezeno, "Taková rozjížďka u téhle regaty není.");

        var (_, proc) = await LhutaAsync(rozjizdka, k.Uznana, cas.GetUtcNow(), ct);
        if (proc is not null) return new(OdmitnutiProtestu.Stav, proc);

        var proti = vstup.Proti.Distinct().ToArray();
        if (proti.Length == 0) return new(OdmitnutiProtestu.Vstup, "Vyber aspoň jednu loď, na kterou protestuješ.");
        if (proti.Contains(k.Ucast.PrihlaskaId))
            return new(OdmitnutiProtestu.Vstup, "Na vlastní loď se neprotestuje.");
        var popis = string.IsNullOrWhiteSpace(vstup.Popis) ? null : vstup.Popis.Trim();
        if (popis is { Length: > MaxPopis })
            return new(OdmitnutiProtestu.Vstup, $"Popis je dlouhý. Stačí {MaxPopis} znaků, zbytek řekneš komisi.");

        var vRozjizdce = await db.Vysledky
            .Where(v => v.RozjizdkaId == rozjizdka.Id)
            .Select(v => v.Ucast!.PrihlaskaId)
            .ToListAsync(ct);
        if (proti.FirstOrDefault(p => !vRozjizdce.Contains(p)) is var cizi and not 0)
            return new(OdmitnutiProtestu.Vstup, $"Loď {cizi} v {rozjizdka.Cislo}. rozjížďce nejela.");

        var podani = new PodaniProtestu
        {
            RozjizdkaId = rozjizdka.Id,
            ProtestujiciPrihlaskaId = k.Ucast.PrihlaskaId,
            ProtiPrihlaskam = proti,
            Popis = popis,
            ZadaZprosteni = vstup.ZadaZprosteni,
            PodanoV = cas.GetUtcNow(),
            PodalKlicId = klic.Id,
            PodalUcetId = klic.DrzitelUcetId,
        };
        db.PodaniProtestu.Add(podani);
        await db.SaveChangesAsync(ct);

        return VysledekProtestu.Ok((await PodaniAsync(k.ZavodId, ct)).Single(p => p.Id == podani.Id));
    }

    /// <summary>
    /// Posádka protest stáhne. Jde to, dokud komise u žádné z jeho lodí
    /// nezapsala rozhodnutí a dokud regata není uznaná. Lhůta tu nehraje
    /// roli: stáhnout se dá i po ní.
    /// </summary>
    public async Task<VysledekProtestu> StahniAsync(
        KlicLodi klic, string serie, string zavod, int id, CancellationToken ct)
    {
        var (nalezeno, k) = await KontextAsync(klic, serie, zavod, ct);
        if (!nalezeno) return new(OdmitnutiProtestu.Nenalezeno, "Taková regata není.");
        if (k is null)
            return new(OdmitnutiProtestu.CiziLod, "Tenhle telefon na téhle regatě za žádnou loď nejede.");
        if (k.Vypnute) return new(OdmitnutiProtestu.Stav, Protesty.Vypnute);

        var podani = await db.PodaniProtestu
            .FirstOrDefaultAsync(p => p.Id == id && p.Rozjizdka!.ZavodId == k.ZavodId, ct);
        if (podani is null) return new(OdmitnutiProtestu.Nenalezeno, "Takový protest u téhle regaty není.");
        if (podani.ProtestujiciPrihlaskaId != k.Ucast.PrihlaskaId)
            return new(OdmitnutiProtestu.CiziLod, "Stáhnout protest smí jen loď, která ho podala.");
        if (podani.StazenoV is not null) return new(OdmitnutiProtestu.Stav, "Protest je už stažený.");
        if (k.Uznana) return new(OdmitnutiProtestu.Stav, "Výsledky regaty jsou uznané, protest se už nestahuje.");

        var stav = (await PodaniAsync(k.ZavodId, ct)).Single(p => p.Id == id);
        if (stav.Rozhodnuto)
            return new(OdmitnutiProtestu.Stav, "Komise už rozhodla. Stažení řeš s rozhodčím.");

        podani.StazenoV = cas.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return VysledekProtestu.Ok(stav with { StazenoV = podani.StazenoV });
    }

    /// <summary>
    /// Podané protesty regaty, v pořadí podání — pro posádku i pro
    /// formulář rozhodnutí. Stažené jsou tu taky, s časem stažení.
    /// </summary>
    public async Task<List<PodaniProtestuDto>> PodaniAsync(int zavodId, CancellationToken ct)
    {
        var podani = await db.PodaniProtestu
            .AsNoTracking()
            .Where(p => p.Rozjizdka!.ZavodId == zavodId)
            .OrderBy(p => p.PodanoV).ThenBy(p => p.Id)
            .Select(p => new
            {
                p.Id, p.RozjizdkaId, p.Rozjizdka!.Cislo, p.ProtestujiciPrihlaskaId, p.ProtiPrihlaskam,
                p.Popis, p.PodanoV, p.StazenoV, p.ZadaZprosteni,
            })
            .ToListAsync(ct);
        if (podani.Count == 0) return [];

        var serieId = await db.Zavody.Where(z => z.Id == zavodId).Select(z => z.SerieId).FirstAsync(ct);
        var lode = await db.Prihlasky
            .Where(p => p.SerieId == serieId)
            .Select(p => new LodKProtestuDto(p.Id, p.NazevLodi ?? p.Lod!.Nazev, p.Lod!.CisloPlachty))
            .ToDictionaryAsync(l => l.PrihlaskaId, ct);
        LodKProtestuDto L(int id) => lode.GetValueOrDefault(id) ?? new LodKProtestuDto(id, "neznámá loď", null);

        var rozjizdkyIds = podani.Select(p => p.RozjizdkaId).Distinct().ToList();
        var rozhodnuti = await db.Vysledky
            .Where(v => rozjizdkyIds.Contains(v.RozjizdkaId) && v.ProtestZapsanoV != null)
            .Select(v => new { v.RozjizdkaId, v.Ucast!.PrihlaskaId, Kdy = v.ProtestZapsanoV!.Value })
            .ToListAsync(ct);

        return
        [
            .. podani.Select(p => new PodaniProtestuDto(
                p.Id, p.Cislo, L(p.ProtestujiciPrihlaskaId),
                [.. p.ProtiPrihlaskam.Select(L)],
                p.Popis, p.PodanoV, p.StazenoV,
                rozhodnuti.Any(r => r.RozjizdkaId == p.RozjizdkaId && r.Kdy >= p.PodanoV
                                    && (r.PrihlaskaId == p.ProtestujiciPrihlaskaId
                                        || p.ProtiPrihlaskam.Contains(r.PrihlaskaId))),
                ZadaZprosteni: p.ZadaZprosteni)),
        ];
    }

    /// <summary>
    /// Konec lhůty a proč podat nejde. Lhůtu počítá <see cref="Protesty.Limit"/>
    /// z posledního dojezdu a zkrácení rozhodčím — týž výpočet, jaký drží
    /// podpis rozjížďky.
    /// </summary>
    private async Task<(DateTimeOffset? Limit, string? ProcNe)> LhutaAsync(
        Rozjizdka r, bool uznana, DateTimeOffset ted, CancellationToken ct)
    {
        var posledni = await db.Vysledky.Where(v => v.RozjizdkaId == r.Id).MaxAsync(v => v.DojezdV, ct);
        var limit = Protesty.Limit(posledni, r.ProtestniLhutaDo);
        return (limit, Protesty.ProcNejdePodat(r.Stav, uznana, posledni, ted, r.ProtestniLhutaDo));
    }

    private async Task<ILookup<int, LodKProtestuDto>> LodeRozjizdekAsync(int zavodId, CancellationToken ct) =>
        (await db.Vysledky
            .Where(v => v.Rozjizdka!.ZavodId == zavodId)
            .OrderBy(v => v.PoradiVCili == null).ThenBy(v => v.PoradiVCili)
            .Select(v => new
            {
                v.RozjizdkaId,
                Lod = new LodKProtestuDto(
                    v.Ucast!.PrihlaskaId,
                    v.Ucast.Prihlaska!.NazevLodi ?? v.Ucast.Prihlaska.Lod!.Nazev,
                    v.Ucast.Prihlaska.Lod!.CisloPlachty),
            })
            .ToListAsync(ct))
        .ToLookup(x => x.RozjizdkaId, x => x.Lod);

    private static LodKProtestuDto Lod(Prihlaska p) =>
        new(p.Id, p.NazevLodi ?? p.Lod?.Nazev ?? "", p.Lod?.CisloPlachty);
}
