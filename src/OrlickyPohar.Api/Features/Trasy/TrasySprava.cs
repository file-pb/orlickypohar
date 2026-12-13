using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Okna;

namespace OrlickyPohar.Api.Features.Trasy;

/// <summary>Co telefon posílá při zakládání trasy.</summary>
public record ZalozTrasuVstup(
    string LokalniId,
    string Lod,
    string? Regata,
    ZdrojTrasy Zdroj,
    DateTimeOffset Zacatek);

/// <summary>Jeden bod v dávce. Časy posílá telefon tak, jak je naměřil.</summary>
public record BodVstup(
    long LokalniId,
    double Sirka,
    double Delka,
    double? PresnostM,
    double? RychlostMS,
    double? Kurz,
    double? VyskaM,
    DateTimeOffset CasGps,
    DateTimeOffset CasZarizeni,
    bool Podvrzeny,
    /// <summary>
    /// Stav baterie telefonu v procentech, když bod vznikl. Volitelné —
    /// starší appka ho neposílá a změny API jsou jen aditivní.
    /// </summary>
    int? BaterieProcent = null);

/// <summary>Trasa tak, jak ji vidí ten, kdo ji nahrál.</summary>
/// <param name="Regata">Jméno regaty, jak ho zadala posádka. Volný text.</param>
/// <param name="ZavodId">
/// Regata, ke které server trasu přiřadil podle běžícího okna. Tohle je ta
/// vazba, která platí — jméno výš je jen to, co kdo napsal.
/// </param>
public record TrasaDto(
    string LokalniId,
    string Lod,
    string? Regata,
    ZdrojTrasy Zdroj,
    DateTimeOffset Zacatek,
    DateTimeOffset? Konec,
    int PocetBodu,
    long? PosunMs,
    bool Dokoncena,
    long? PosledniBod,
    int? ZavodId = null,
    long? OknoKonciZaMs = null);

/// <summary>
/// Kolik bodů z dávky bylo nových. Telefon podle toho pozná, že se dávka
/// přijala — a že opakované poslání nic nezdvojilo.
/// </summary>
/// <param name="OknoKonciZaMs">
/// Za kolik milisekund od odpovědi končí okno, do kterého trasa patří;
/// nula nebo záporné číslo znamená, že už skončilo. <c>null</c>, když trasa
/// okno nemá. Viz <see cref="TrasySprava.KonciZaMs"/>.
/// </param>
/// <param name="Spor">
/// Za tutéž loď teď posílá polohu i jiný telefon, který je jinde (závěr
/// konzilia <c>posadka-na-regatu</c>, bod 6). <b>Body se přijaly</b>; je to
/// jen zpráva pro člověka s telefonem, ne odmítnutí. O sporu se dozví oba
/// telefony a pořadatel ho vidí v přehledu pole.
/// </param>
/// <param name="SporVzdalenostM">
/// Jak daleko je ten druhý telefon, v metrech, když se to dá říct.
/// </param>
public record DavkaDto(
    int Prijato,
    int Preskoceno,
    long? PosledniBod,
    long? OknoKonciZaMs = null,
    bool Spor = false,
    int? SporVzdalenostM = null);

/// <summary>
/// Nahrávání tras z telefonu.
/// <para>
/// <b>Všechno je idempotentní.</b> Na vodě signál padá a dávka se bude
/// posílat znovu; z toho plyne celý návrh. Trasa se pozná podle
/// identifikátoru z telefonu, bod podle pořadového čísla v rámci trasy.
/// Opakované nahrání téže dávky tedy nic nezdvojí ani nepřepíše — to je
/// přejímací podmínka č. 3, *„žádné duplicity ani ztracený potvrzený
/// úsek"*.
/// </para>
/// <para>
/// <b>Trasa zůstává rozdělaná, dokud ji posádka neuzavře.</b> Doposlat jde
/// kdykoli, i po restartu appky — přejímací podmínka č. 4.
/// </para>
/// </summary>
public class TrasySprava(AppDbContext db, TimeProvider cas, OknaSprava okna)
{
    /// <summary>
    /// Co se řekne telefonu, který chce zaznamenávat mimo okno regaty.
    /// Hláška je pro člověka na palubě, ne pro protokol.
    /// </summary>
    public const string MimoOkno =
        "Teď neběží žádné okno regaty, ve které je tahle loď přihlášená. "
        + "Záznam se smí nahrávat od rozpravy do uzavření závodního dne.";

    /// <summary>
    /// Založí trasu, nebo vrátí tu, která už pod tímtéž identifikátorem
    /// existuje. Volá se před první dávkou a smí se zavolat kolikrát chce.
    /// <para>
    /// <b>Bez běžícího okna regaty trasa nevznikne.</b> Záznam smí běžet,
    /// jen když je loď v té regatě přihlášená a běží její okno — jinak by
    /// z trackeru bylo sledovací zařízení, které zaznamená cestu přes
    /// hospodu domů. Už založená trasa se tím neuzavírá: <b>doposílat jde
    /// i po uzavření dne</b>, protože výpadek sítě na vodě je normál, ne
    /// porucha.
    /// </para>
    /// </summary>
    /// <returns>
    /// Trasu, nebo důvod odmítnutí z <see cref="DuvodOdmitnutiTrasy"/>:
    /// <c>lod-dnes-nejede</c>, když loď ten den podle přihlášek nikde
    /// nezávodí, jinak <c>mimo-okno</c> (čeká se na rozpravu, nebo den
    /// skončil). Odmítnutí je pořád jedno a totéž; důvod jen říká, které.
    /// </returns>
    public async Task<(TrasaDto? Trasa, string? Duvod)> ZalozAsync(
        KlicLodi klic, ZalozTrasuVstup vstup, CancellationToken ct)
    {
        var trasa = await db.Trasy
            .FirstOrDefaultAsync(t => t.KlicId == klic.Id && t.LokalniId == vstup.LokalniId, ct);

        if (trasa is null)
        {
            var ted = cas.GetUtcNow();
            var zacatek = vstup.Zacatek.ToUniversalTime();

            // Okno se hledá nejdřív k začátku záznamu, teprve pak k teď.
            // Pořadí je schválně takové: záznam patří tomu dni, ve kterém
            // začal, a telefon ho smí založit se zpožděním, až chytí signál.
            // Hodiny telefonu se ale dají přestavit, takže „teď" je záchrana
            // pro případ, kdy se rozešly — jinak by loď, která skutečně jede
            // v okně, přišla o celý záznam kvůli špatně nastavenému času.
            var okno = await okna.ProLodAsync(klic.LodId, zacatek, ct)
                       ?? await okna.ProLodAsync(klic.LodId, ted, ct);

            if (okno is null)
            {
                // <b>Které „mimo okno" to je.</b> Loď přihlášená na dnešní
                // regatu čeká na rozpravu a telefon to má zkoušet dál; loď,
                // která ten den nikde nejede, se nedočká a telefon má
                // přestat. Den se bere jako v `ZavodnikSprava.DnesniAsync`
                // (pražský), a to k začátku záznamu i k teď — ze stejného
                // důvodu jako hledání okna výš.
                var jede = await okna.JedeAsync(
                    klic.LodId,
                    Praha.Den(zacatek),
                    Praha.Den(ted), ct);
                return (null, jede ? DuvodOdmitnutiTrasy.MimoOkno : DuvodOdmitnutiTrasy.LodDnesNejede);
            }

            trasa = new Trasa
            {
                ZavodId = okno.ZavodId,
                OknoId = okno.Id,
                LokalniId = vstup.LokalniId,
                KlicId = klic.Id,
                LodId = klic.LodId,
                LodNazev = vstup.Lod.Trim(),
                RegataNazev = string.IsNullOrWhiteSpace(vstup.Regata) ? null : vstup.Regata.Trim(),
                Zdroj = vstup.Zdroj,
                Zacatek = zacatek,
                NahranoV = ted,
                PosledniDavkaV = ted,
                // Posun se měří jednou, při založení: jak dalece se hodiny
                // telefonu rozešly s našimi v okamžiku, kdy záznam začal.
                // Ukládá se, nezahlazuje — viz Trasa.PosunMs.
                PosunMs = (long)(ted - zacatek).TotalMilliseconds,
            };
            db.Trasy.Add(trasa);
            await db.SaveChangesAsync(ct);
        }

        return (await DtoAsync(trasa, ct), null);
    }

    /// <summary>
    /// Přijme dávku bodů. Body, které už pod svým pořadovým číslem existují,
    /// se přeskočí — opakované poslání dávky tedy nic nezdvojí.
    /// </summary>
    public async Task<DavkaDto?> PridejAsync(
        KlicLodi klic, string lokalniId, IReadOnlyList<BodVstup> body, CancellationToken ct)
    {
        var trasa = await db.Trasy
            .FirstOrDefaultAsync(t => t.KlicId == klic.Id && t.LokalniId == lokalniId, ct);
        if (trasa is null) return null;

        var prichozi = body.Select(b => b.LokalniId).ToHashSet();
        var jiztam = await db.TrasaBody
            .Where(b => b.TrasaId == trasa.Id && prichozi.Contains(b.LokalniId))
            .Select(b => b.LokalniId)
            .ToHashSetAsync(ct);

        var nove = body
            .Where(b => !jiztam.Contains(b.LokalniId))
            // Tatáž dávka může nést týž bod dvakrát, když si ho telefon
            // zopakoval při opravě fronty; bereme první.
            .GroupBy(b => b.LokalniId)
            .Select(g => g.First())
            .Select(b => new TrasaBod
            {
                TrasaId = trasa.Id,
                LokalniId = b.LokalniId,
                Sirka = b.Sirka,
                Delka = b.Delka,
                PresnostM = b.PresnostM,
                RychlostMS = b.RychlostMS,
                Kurz = b.Kurz,
                VyskaM = b.VyskaM,
                CasGps = b.CasGps.ToUniversalTime(),
                CasZarizeni = b.CasZarizeni.ToUniversalTime(),
                Podvrzeny = b.Podvrzeny,
            })
            .ToList();

        if (nove.Count > 0) db.TrasaBody.AddRange(nove);
        trasa.PosledniDavkaV = cas.GetUtcNow();

        /* <b>Baterie se drží u klíče, ne u bodu.</b> Zajímá nás stav
           telefonu teď, ne jak klesal — a otázka zní „vydrží do konce
           rozjížďky?", ne „kdy byl na sedmdesáti". Bere se poslední bod
           dávky, který ji hlásí; starší appka neposílá nic a pak se
           nepřepisuje, protože `null` znamená „neříká", ne „vybitá". */
        if (body.LastOrDefault(b => b.BaterieProcent is not null)?.BaterieProcent is { } stav)
            klic.BaterieProcent = Math.Clamp(stav, 0, 100);
        await db.SaveChangesAsync(ct);

        var posledni = await db.TrasaBody
            .Where(b => b.TrasaId == trasa.Id)
            .MaxAsync(b => (long?)b.LokalniId, ct);

        var (spor, vzdalenost) = await SporAsync(trasa, ct);
        return new DavkaDto(
            nove.Count, body.Count - nove.Count, posledni, await KonciZaMsAsync(trasa, ct),
            spor, vzdalenost);
    }

    /// <summary>
    /// Je telefon téhle trasy ve sporu s jiným telefonem své lodi? Čte se
    /// ze snímku pole, který drží cache — dávky chodí po minutě z každého
    /// telefonu a výběr polohy se kvůli nim nepočítá znovu.
    /// </summary>
    private async Task<(bool Spor, int? VzdalenostM)> SporAsync(Trasa trasa, CancellationToken ct)
    {
        if (trasa.ZavodId is not { } zavodId) return (false, null);

        var snimek = await new Polohy.PolohySprava(db, cas, okna).SnimekAsync(zavodId, ct);
        if (snimek.Spory.FirstOrDefault(s => s.LodId == trasa.LodId) is not { } spor) return (false, null);
        if (spor.Telefony.FirstOrDefault(t => t.KlicId == trasa.KlicId) is not { } ja) return (false, null);

        // Ukázaný telefon se ptá „jak daleko je ten druhý“, ostatní „jak
        // daleko jsem od ukázaného“. Bez ukázaného (nerozhodnuto) se to
        // říct nedá a věta obejde číslo.
        var vzdalenost = ja.Ukazany
            ? spor.Telefony.Where(t => !t.Ukazany).Max(t => t.VzdalenostM)
            : ja.VzdalenostM;
        return (true, vzdalenost);
    }

    /// <summary>
    /// Uzavře nahrávání. Do té doby je trasa rozdělaná a smí se doposílat.
    /// </summary>
    public async Task<TrasaDto?> DokonciAsync(
        KlicLodi klic, string lokalniId, DateTimeOffset? konec, CancellationToken ct)
    {
        var trasa = await db.Trasy
            .FirstOrDefaultAsync(t => t.KlicId == klic.Id && t.LokalniId == lokalniId, ct);
        if (trasa is null) return null;

        trasa.Dokoncena = true;
        trasa.Konec = konec?.ToUniversalTime() ?? trasa.Konec;
        await db.SaveChangesAsync(ct);
        return await DtoAsync(trasa, ct);
    }

    public async Task<List<TrasaDto>> MojeAsync(KlicLodi klic, CancellationToken ct)
    {
        var trasy = await db.Trasy
            .Where(t => t.KlicId == klic.Id)
            .OrderByDescending(t => t.Zacatek)
            .ToListAsync(ct);

        var vysledek = new List<TrasaDto>(trasy.Count);
        foreach (var t in trasy) vysledek.Add(await DtoAsync(t, ct));
        return vysledek;
    }

    private async Task<TrasaDto> DtoAsync(Trasa t, CancellationToken ct)
    {
        var pocet = await db.TrasaBody.CountAsync(b => b.TrasaId == t.Id, ct);
        var posledni = await db.TrasaBody
            .Where(b => b.TrasaId == t.Id)
            .MaxAsync(b => (long?)b.LokalniId, ct);

        return new TrasaDto(
            t.LokalniId, t.LodNazev, t.RegataNazev, t.Zdroj, t.Zacatek, t.Konec,
            pocet, t.PosunMs, t.Dokoncena, posledni, t.ZavodId, await KonciZaMsAsync(t, ct));
    }

    private async Task<long?> KonciZaMsAsync(Trasa t, CancellationToken ct)
    {
        if (t.OknoId is not { } oknoId) return null;
        var okno = await db.Okna.FirstOrDefaultAsync(o => o.Id == oknoId, ct);
        return okno is null ? null : KonciZaMs(okno, cas.GetUtcNow());
    }

    /// <summary>
    /// <b>Kdy má telefon přestat zaznamenávat</b> — za kolik milisekund
    /// končí okno trasy (Z3, 6. 12. 2026).
    /// <para>
    /// Okno končí samo: tvrdým koncem z rozpravy, dřív po <i>Jedeme do
    /// přístavu</i> (<see cref="OrlickyPohar.Api.Features.Zavody.KonecDne.RezervaNaNavrat"/>), nebo
    /// uzavřením na webu. Server ale body do už založené trasy bere dál —
    /// doposlat se musí dát i večer z hospody — a podle času bodu je
    /// odmítnout nemůže, protože hodiny telefonu se rozcházejí
    /// (<see cref="Trasa.PosunMs"/>). Skončit proto musí záznam v telefonu.
    /// </para>
    /// <para>
    /// <b>Relativně, ne jako okamžik</b>: telefon si konec přepočte na své
    /// hodiny k okamžiku odpovědi, takže rozjeté hodiny nevadí. Chodí
    /// s každou odpovědí, takže zkrácení okna se telefon dozví s první
    /// dávkou po něm, a pamatuje si ho i bez signálu.
    /// </para>
    /// </summary>
    public static long KonciZaMs(OknoRegaty okno, DateTimeOffset ted) =>
        (long)(okno.Konec - ted).TotalMilliseconds;
}
