using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Revize jedné rozjížďky — otisk souhrnu, který rozhodčí viděl.</summary>
public record RevizeRozjizdkyDto(int Cislo, int Revize);

/// <summary>Jeden řádek historie uznání. <c>Kdo</c> je zobrazované jméno, u migrace a importu prázdné.</summary>
public record ZaznamUznaniDto(UdalostUznani Udalost, DateTimeOffset Kdy, string? Kdo, string? Duvod);

/// <summary>Rozjížďka v souhrnu pro druhé klepnutí a v kartách pod blokem.</summary>
/// <param name="ZmenenoPoVyveseni">Sada se změnila po vyvěšení předběžných — souhrn to musí říct.</param>
/// <param name="Opravuje">Uznání je vzaté zpět a tahle rozjížďka se od snímku změnila nebo je otevřená.</param>
public record RozjizdkaVSouhrnuDto(
    int Cislo,
    StavRozjizdky Stav,
    StavVysledku StavVysledku,
    bool DoSerie,
    bool Zrusena,
    string? DuvodZruseni,
    DateTimeOffset? PredbezneVyvesenoV,
    bool ZmenenoPoVyveseni,
    string? DuvodRevize,
    bool Opravuje,
    int PocetVysledku);

/// <summary>
/// Souhrn ke druhému klepnutí, který jde přečíst nahlas po řádcích
/// (ZAVER, bod 1): kolik se počítá, kolik je zrušených, lodě a třídy,
/// a u regaty bez rozhodčího, kdo ji ukončil.
/// </summary>
public record SouhrnUznaniDto(
    int Pocitanych,
    int Zrusenych,
    int Lodi,
    int Kategorii,
    IReadOnlyList<RozjizdkaVSouhrnuDto> Rozjizdky,
    string? KonecDneDal);

/// <summary>Protestní lhůta regaty pro blok. Pravidlo je v <see cref="Uznani.Lhuta"/>.</summary>
public record LhutaUznaniDto(
    DateTimeOffset? Zaklad,
    DateTimeOffset? Do,
    bool Uplynula,
    bool Zkracena,
    bool Fixovana,
    string? ZkraceniNeplati,
    string? DuvodZkraceni,
    string? Zkratil);

/// <summary>
/// <b>Blok „Uznání" ve správě regaty</b>, všechno, co web potřebuje pro
/// čtyři stavy z makety (nejde uznat, jde uznat, uznáno, v opravě).
/// </summary>
/// <param name="JdeUznat">Všechny podmínky platí — „Uznat výsledky regaty".</param>
/// <param name="JdeUznatSeZkracenim">Drží jen běžící lhůta — „Uznat a zkrátit lhůtu" s <see cref="PredvyplnenyDuvod"/>.</param>
/// <param name="Otisk">Revize rozjížděk, jak je souhrn ukazuje. Pošli je beze změny v <see cref="UznaniVstup.Otisk"/>.</param>
/// <param name="SnimekV">Kdy byla regata naposled uznaná — „v poháru zatím platí uznané z…".</param>
/// <param name="Poznamka">Věta pro veřejnost, dokud regata uznaná není (<see cref="Zavod.PoznamkaUznani"/>).</param>
public record UznaniRegatyDto(
    string Zavod,
    string ZavodNazev,
    bool Uznano,
    DateTimeOffset? UznanoV,
    string? Uznal,
    DateTimeOffset? SnimekV,
    bool SmiUznat,
    bool JdeUznat,
    bool JdeUznatSeZkracenim,
    IReadOnlyList<PodminkaUznaniDto> Podminky,
    LhutaUznaniDto Lhuta,
    SouhrnUznaniDto Souhrn,
    IReadOnlyList<RevizeRozjizdkyDto> Otisk,
    string PredvyplnenyDuvod,
    IReadOnlyList<ZaznamUznaniDto> Historie,
    DateTimeOffset? VzatoZpetV,
    string? DuvodVzetiZpet,
    IReadOnlyList<int> Opravuje,
    // Aditivně, na konci.
    string? Poznamka = null,
    // Vede regata protesty? Vypnuté nemají podmínku lhůty (12. 12. 2026).
    bool ProtestyZapnute = true);

/// <summary>
/// Uznání. <c>Otisk</c> jsou revize ze souhrnu; <c>DuvodZkraceni</c> zkrátí
/// běžící lhůtu na teď v témž požadavku — tok na nejvýš tři klepnutí.
/// </summary>
public record UznaniVstup(IReadOnlyList<RevizeRozjizdkyDto> Otisk, string? DuvodZkraceni = null);

/// <summary>Vzetí uznání zpět. Důvod je povinný.</summary>
public record VzetiUznaniVstup(string? Duvod);

/// <summary>Věta pro veřejnost u předběžných výsledků. Prázdná ji smaže.</summary>
public record PoznamkaUznaniVstup(string? Poznamka);

/// <summary>Jak dopadl pokus o uznání.</summary>
public record VysledekUznani(
    string? Chyba = null,
    IReadOnlyList<PodminkaUznaniDto>? Podminky = null,
    bool Konflikt = false)
{
    public static readonly VysledekUznani Ok = new();
}

/// <summary>
/// Uznání výsledků za celou regatu — databáze kolem pravidel z <see cref="Uznani"/>.
/// <para>
/// <b>Jedna transakce se zámkem</b> (<see cref="ZamekRegaty"/>): regata,
/// potom rozjížďky podle <c>Id</c>. Uznání čte rozjížďky, porovnává je
/// s otiskem souhrnu a mění je; bez zámku by mezi porovnáním a zápisem
/// prošlo vrácení k revizi a uznala by se sada, kterou nikdo neviděl.
/// </para>
/// </summary>
public class UznaniSprava(AppDbContext db, TimeProvider cas)
{
    /// <summary>Stav bloku „Uznání" pro správu regaty.</summary>
    public async Task<UznaniRegatyDto> PrehledAsync(int zavodId, bool smi, CancellationToken ct)
    {
        var zavod = await db.Zavody.AsNoTracking().FirstAsync(z => z.Id == zavodId, ct);
        var rozjizdky = await db.Rozjizdky.AsNoTracking().Where(r => r.ZavodId == zavodId)
            .OrderBy(r => r.Cislo).ToListAsync(ct);
        return await DtoAsync(zavod, rozjizdky, smi, ct);
    }

    /// <summary>
    /// Uzná výsledky regaty. Pod zámkem porovná otisk, ověří podmínky,
    /// případně zkrátí lhůtu, zamkne rozjížďky, pustí je ven, uloží snímek
    /// a historii a zařadí jeden push — všechno, nebo nic.
    /// </summary>
    public async Task<VysledekUznani> UznejAsync(
        int zavodId, Guid kdo, UznaniVstup vstup, Upozorneni.UpozorneniSprava upozorneni,
        CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);

        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        await db.Entry(zavod).ReloadAsync(ct);
        var rozjizdky = await db.Rozjizdky.Where(r => r.ZavodId == zavodId).OrderBy(r => r.Id).ToListAsync(ct);
        foreach (var r in rozjizdky) await db.Entry(r).ReloadAsync(ct);

        if (Kalendar.ProcNejdePoharove(zavod.Druh) is { } akce) return new VysledekUznani(akce);

        var ted = cas.GetUtcNow();
        var regata = await ProUznaniAsync(zavod, rozjizdky, ted, ct);

        // Už uznaná regata se hlásí dřív než otisk: klient, který uznával
        // zároveň s někým jiným, má slyšet „už je uznaná", ne „souhrn neplatí".
        if (regata.Uznana) return new VysledekUznani("Regata je už uznaná.", Konflikt: true);

        if (Uznani.ProcNesediOtisk(vstup.Otisk ?? [], regata.Rozjizdky) is { } otisk)
            return new VysledekUznani(otisk, Konflikt: true);

        var sZkracenim = !string.IsNullOrWhiteSpace(vstup.DuvodZkraceni);
        if (sZkracenim && Uznani.ProcNejdeZkratit(vstup.DuvodZkraceni) is { } zkraceni)
            return new VysledekUznani(zkraceni);

        var nesplnene = Uznani.ProcNejdeUznat(regata, ted, sZkracenim);
        if (nesplnene.Count > 0)
            return new VysledekUznani(
                "Výsledky regaty zatím uznat nejde: " + string.Join(" ", nesplnene.Select(p => p.Veta)),
                nesplnene);

        // Zkrácení jen tehdy, když lhůta opravdu běží. Důvod poslaný nad
        // uplynulou nebo zafixovanou lhůtou se neukládá — nic nezkracuje
        // a v historii by stál pokyn, který nic neudělal.
        var lhuta = Uznani.Lhuta(regata, ted);
        if (sZkracenim && !lhuta.Uplynula)
        {
            zavod.LhutaRegatyZkracenaDo = ted;
            zavod.LhutaRegatyZaklad = lhuta.Zaklad;
            zavod.LhutaRegatyZkratilId = kdo;
            zavod.LhutaRegatyDuvod = vstup.DuvodZkraceni!.Trim();
            regata = regata with { ZkracenaDo = ted, ZkracenaZaklad = lhuta.Zaklad };
            lhuta = Uznani.Lhuta(regata, ted);
        }

        // Zamkne, co zůstalo otevřené: <b>jediná cesta KRevizi → Schvaleno</b>
        // (ZAVER, bod 3). Potvrzené zůstává potvrzené. Pustí ven bez pushů
        // po rozjížďkách — push je jeden, za regatu.
        foreach (var r in rozjizdky.Where(r => Workflow.Plati(r.StavVysledku)))
        {
            if (r.StavVysledku != StavVysledku.Potvrzeno) r.StavVysledku = StavVysledku.Schvaleno;
            r.Publikovano = true;
        }

        var opakovane = zavod.SnimekUznani is not null;

        zavod.VysledkyUznanoV = ted;
        zavod.UznalId = kdo;
        // Věta „uznání čekám do…" s uznáním zmizí (Z4) — splnila se.
        zavod.PoznamkaUznani = null;
        zavod.SnimekUznani = Uznani.Uloz(await SnimekAsync(db, rozjizdky, ct));
        zavod.SnimekUznaniV = ted;
        // Fixace lhůty: oprava po vzetí zpět ji znovu nespustí (ZAVER, bod 5).
        zavod.LhutaRegatyFixovanaDo = lhuta.Do;
        zavod.RozjizdkyPriUznani = [.. rozjizdky.Select(r => r.Id)];
        if (zavod.Stav != StavZavodu.Odjety) zavod.Stav = StavZavodu.Odjety;

        db.HistorieUznani.Add(new ZaznamUznani
        {
            ZavodId = zavod.Id, Udalost = UdalostUznani.Uznano, Kdy = ted, KdoId = kdo,
            Duvod = sZkracenim && zavod.LhutaRegatyZkracenaDo == ted
                ? $"{Uznani.Prohlaseni} Lhůta zkrácena: {zavod.LhutaRegatyDuvod}"
                : Uznani.Prohlaseni,
        });

        // <b>Jeden push, jen při přechodu na uznáno</b>, v téže transakci
        // (outbox). Je to jediný push výsledků: předběžné po rozjížďkách
        // jdou ven samy a bez zprávy (revize průchodů, Z2). Zámek drží
        // druhé uznání venku, takže dvakrát neodejde.
        var serie = await db.Serie.Where(s => s.Id == zavod.SerieId).Select(s => s.Slug).FirstAsync(ct);
        upozorneni.Zarad(
            Upozorneni.Odbery.Serie(serie),
            zavod.Nazev,
            opakovane ? Upozorneni.Zpravy.UznaniZnovu : Upozorneni.Zpravy.UznaniPrvni,
            $"/serie/{serie}/zavody/{zavod.Slug}/vysledky");

        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return VysledekUznani.Ok;
    }

    /// <summary>
    /// Vezme uznání zpět. Snímek zůstává — pohár z něj počítá dál, dokud se
    /// oprava znovu neuzná. Rozjížďky zůstávají <c>Schvaleno</c>; oprava
    /// jde přes vrácení k revizi.
    /// </summary>
    public async Task<string?> VezmiZpetAsync(int zavodId, Guid kdo, string? duvod, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);

        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        await db.Entry(zavod).ReloadAsync(ct);

        if (Uznani.ProcNejdeVzitZpet(zavod.VysledkyUznanoV is not null, duvod) is { } chyba) return chyba;

        zavod.VysledkyUznanoV = null;
        zavod.UznalId = null;
        db.HistorieUznani.Add(new ZaznamUznani
        {
            ZavodId = zavod.Id, Udalost = UdalostUznani.VzatoZpet, Kdy = cas.GetUtcNow(), KdoId = kdo,
            Duvod = duvod!.Trim(),
        });

        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return null;
    }

    /// <summary>
    /// Zapíše, změní nebo smaže větu pro veřejnost (Z4). <b>Žádná zpráva
    /// ven s ní neodchází</b> a do historie uznání se nepíše — není to
    /// rozhodnutí, jen vysvětlení, proč se čeká.
    /// </summary>
    public async Task<string?> PoznamkaAsync(int zavodId, string? poznamka, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);

        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        await db.Entry(zavod).ReloadAsync(ct);

        if (Uznani.ProcNejdePoznamka(zavod.VysledkyUznanoV is not null, poznamka) is { } chyba) return chyba;

        zavod.PoznamkaUznani = string.IsNullOrWhiteSpace(poznamka) ? null : poznamka.Trim();

        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return null;
    }

    /// <summary>
    /// Snímek z živých dat: platné rozjížďky a jejich řádky výsledků. Bere
    /// rozjížďky z paměti (může v nich být neuložená změna stavu), řádky
    /// z databáze — ty uznání nemění.
    /// </summary>
    public static async Task<SnimekUznani> SnimekAsync(
        AppDbContext db, IReadOnlyList<Rozjizdka> rozjizdky, CancellationToken ct)
    {
        var platne = rozjizdky.Where(r => Workflow.Plati(r.StavVysledku)).OrderBy(r => r.Cislo).ToList();
        var ids = platne.Select(r => r.Id).ToList();

        var radky = await db.Vysledky.AsNoTracking()
            .Where(v => ids.Contains(v.RozjizdkaId))
            .OrderBy(v => v.Id)
            .Select(v => new { v.RozjizdkaId, v.UcastId, v.PoradiVCili, v.Kod, v.DojezdV, v.NamerenyCas })
            .ToListAsync(ct);

        return new SnimekUznani(1,
        [
            .. platne.Select(r => new SnimekRozjizdky(
                r.Cislo, r.DoSerie, r.StartV, r.Revize,
                [
                    .. radky.Where(v => v.RozjizdkaId == r.Id).Select(v => new SnimekVysledku(
                        v.UcastId, v.PoradiVCili, v.Kod, v.DojezdV,
                        v.NamerenyCas is { } c ? (int)c.TotalSeconds : null)),
                ])),
        ]);
    }

    /// <summary>Regata tak, jak ji posuzují pravidla uznání.</summary>
    private async Task<RegataProUznani> ProUznaniAsync(
        Zavod zavod, IReadOnlyList<Rozjizdka> rozjizdky, DateTimeOffset ted, CancellationToken ct)
    {
        var ids = rozjizdky.Select(r => r.Id).ToList();
        var souhrny = await db.Vysledky.AsNoTracking()
            .Where(v => ids.Contains(v.RozjizdkaId))
            .GroupBy(v => v.RozjizdkaId)
            .Select(g => new
            {
                Id = g.Key,
                MaVysledek = g.Any(v => v.PoradiVCili != null || v.DojezdV != null),
                Posledni = g.Max(v => v.DojezdV),
            })
            .ToDictionaryAsync(x => x.Id, ct);

        var konecRegaty = zavod is { KonecDneRegataKonci: true, KonecDneV: not null }
                          && KonecDne.Plati(zavod.KonecDneV, regataKonci: true,
                              await KonecDneSprava.PosledniRozpravaAsync(db, zavod.Id, ct), ted);

        return new RegataProUznani(
            zavod.Stav, zavod.Datum, zavod.DatumKonce, konecRegaty, zavod.KonecDneV,
            zavod.VysledkyUznanoV is not null,
            [
                .. rozjizdky.OrderBy(r => r.Cislo).Select(r => new RozjizdkaProUznani(
                    r.Id, r.Cislo, r.Stav, r.StavVysledku, r.DoSerie, r.Revize, r.RevizePriVraceni,
                    souhrny.GetValueOrDefault(r.Id)?.MaVysledek ?? false,
                    souhrny.GetValueOrDefault(r.Id)?.Posledni)),
            ],
            zavod.LhutaRegatyZkracenaDo, zavod.LhutaRegatyZaklad,
            zavod.LhutaRegatyFixovanaDo, zavod.RozjizdkyPriUznani, zavod.ProtestyVypnute);
    }

    private async Task<UznaniRegatyDto> DtoAsync(
        Zavod zavod, IReadOnlyList<Rozjizdka> rozjizdky, bool smi, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        var regata = await ProUznaniAsync(zavod, rozjizdky, ted, ct);
        var podminky = Uznani.Podminky(regata, ted);
        var lhuta = Uznani.Lhuta(regata, ted);

        var jmena = await JmenaAsync(
            [zavod.UznalId, zavod.LhutaRegatyZkratilId, zavod.KonecDneKdoId], ct);

        var historie = await db.HistorieUznani.AsNoTracking()
            .Where(h => h.ZavodId == zavod.Id)
            .OrderBy(h => h.Kdy).ThenBy(h => h.Id)
            .Select(h => new
            {
                h.Udalost, h.Kdy, h.Duvod,
                Kdo = db.Uzivatele.Where(u => u.Id == h.KdoId).Select(u => u.Zobrazovane).FirstOrDefault(),
            })
            .ToListAsync(ct);

        var vzato = zavod.VysledkyUznanoV is null
            ? historie.LastOrDefault(h => h.Udalost == UdalostUznani.VzatoZpet)
            : null;

        var snimek = Uznani.Nacti(zavod.SnimekUznani);
        var opravuje = zavod.VysledkyUznanoV is null && snimek is not null
            ? Opravuje(snimek, rozjizdky)
            : [];

        var pocty = await db.Vysledky.AsNoTracking()
            .Where(v => v.Rozjizdka!.ZavodId == zavod.Id)
            .GroupBy(v => v.RozjizdkaId)
            .Select(g => new { g.Key, Pocet = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Pocet, ct);

        var lode = await db.Ucasti.AsNoTracking()
            .Where(u => u.ZavodId == zavod.Id && (u.Stav == StavUcasti.Prihlasena || u.Stav == StavUcasti.Potvrzena
                                                    || u.Stav == StavUcasti.Vyloucena))
            .Select(u => u.Prihlaska!.KategorieId)
            .ToListAsync(ct);

        return new UznaniRegatyDto(
            zavod.Slug, zavod.Nazev,
            zavod.VysledkyUznanoV is not null, zavod.VysledkyUznanoV,
            zavod.UznalId is { } u ? jmena.GetValueOrDefault(u) : null,
            zavod.SnimekUznaniV,
            smi,
            JdeUznat: podminky.All(p => p.Splnena),
            JdeUznatSeZkracenim: !podminky.All(p => p.Splnena)
                                 && podminky.Where(p => !p.Splnena).All(p => p.ZkratitJde),
            podminky,
            new LhutaUznaniDto(
                lhuta.Zaklad, lhuta.Do, lhuta.Uplynula, lhuta.Zkracena, lhuta.Fixovana, lhuta.ZkraceniNeplati,
                zavod.LhutaRegatyZkracenaDo is null ? null : zavod.LhutaRegatyDuvod,
                zavod.LhutaRegatyZkratilId is { } z ? jmena.GetValueOrDefault(z) : null),
            new SouhrnUznaniDto(
                rozjizdky.Count(r => Workflow.Plati(r.StavVysledku)),
                rozjizdky.Count(r => !Workflow.Plati(r.StavVysledku)),
                lode.Count, lode.Distinct().Count(),
                [
                    .. rozjizdky.OrderBy(r => r.Cislo).Select(r => new RozjizdkaVSouhrnuDto(
                        r.Cislo, r.Stav, r.StavVysledku, r.DoSerie,
                        !Workflow.Plati(r.StavVysledku), r.DuvodZruseni, r.PredbezneVyvesenoV,
                        r.RevizePriVyveseni is { } pri && r.Revize > pri,
                        r.DuvodRevize,
                        opravuje.Contains(r.Cislo),
                        pocty.GetValueOrDefault(r.Id))),
                ],
                zavod.KonecDneKdoId is { } k ? jmena.GetValueOrDefault(k) : null),
            [.. rozjizdky.OrderBy(r => r.Cislo).Select(r => new RevizeRozjizdkyDto(r.Cislo, r.Revize))],
            Uznani.PredvyplnenyDuvod(ted),
            [.. historie.Select(h => new ZaznamUznaniDto(h.Udalost, h.Kdy, h.Kdo, h.Duvod))],
            vzato?.Kdy, vzato?.Duvod,
            opravuje,
            zavod.VysledkyUznanoV is null ? zavod.PoznamkaUznani : null,
            ProtestyZapnute: !zavod.ProtestyVypnute);
    }

    /// <summary>
    /// Které rozjížďky se po vzetí uznání zpět opravují: otevřené, změněné
    /// od snímku, nebo takové, které ve snímku nejsou.
    /// </summary>
    public static IReadOnlyList<int> Opravuje(SnimekUznani snimek, IEnumerable<Rozjizdka> rozjizdky)
    {
        var veSnimku = snimek.Rozjizdky.ToDictionary(r => r.Cislo, r => r.Revize);
        return
        [
            .. rozjizdky
                .Where(r => Workflow.Plati(r.StavVysledku)
                            && (Zapis.Otevreny(r.StavVysledku)
                                || !veSnimku.TryGetValue(r.Cislo, out var revize)
                                || revize != r.Revize))
                .Select(r => r.Cislo)
                .Order(),
        ];
    }

    private async Task<Dictionary<Guid, string>> JmenaAsync(IEnumerable<Guid?> kdo, CancellationToken ct)
    {
        var ids = kdo.OfType<Guid>().Distinct().ToList();
        if (ids.Count == 0) return [];
        return await db.Uzivatele.AsNoTracking().Where(u => ids.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.Zobrazovane, ct);
    }
}
