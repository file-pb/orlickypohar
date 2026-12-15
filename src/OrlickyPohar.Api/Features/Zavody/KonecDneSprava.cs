using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Okna;
using OrlickyPohar.Api.Features.Spolecne;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Zapisuje konec závodního dne a jeho vrácení (<see cref="KonecDne"/>).
/// <para>
/// <b>Jedna transakce se zámkem řádku regaty.</b> Konec dne čte rozjížďky,
/// rozhoduje podle nich a mění je; dva telefony naráz — nebo telefon a web —
/// by bez zámku rozhodly každý nad jiným stavem. Přechody rozjížděk jdou
/// přes <see cref="VysledkySprava.PrepniStavAsync"/>, aby nevznikla druhá
/// cesta k témuž.
/// </para>
/// </summary>
public class KonecDneSprava(
    AppDbContext db, TimeProvider cas, VysledkySprava vysledky, OkolnostiSprava okolnosti)
{
    /// <param name="rozhodci">
    /// <b>Klepl ho rozhodčí?</b> Pak konec dne zamkne dojeté rozjížďky dne
    /// (ZAVER, bod 2) — bez čekání na lhůtu a bez klepnutí navíc. Pořadatelův
    /// konec dne nezamyká: přišel by o zápis, který vrátit neumí (3-ux).
    /// </param>
    public async Task<(KonecDneDto? Konec, string? Chyba)> UkonciAsync(
        int zavodId, Guid kdo, KonecDneVstup vstup, CancellationToken ct, bool rozhodci = false)
    {
        await using var transakce = await db.Database.BeginTransactionAsync(ct);
        var zavod = await ZamkniAsync(zavodId, ct);

        var ted = cas.GetUtcNow();
        // <b>Den se posuzuje podle chvíle rozhodnutí, ne doručení</b>
        // (kontrola 29. 11. 2026): konec dne z fronty, který doletí až ráno,
        // by jinak ze „pro dnešek“ udělal konec regaty. A do databáze v UTC.
        var kdy = CasKlienta.Kdy(vstup.Okolnosti?.KdyRozhodl, ted).Kdy.ToUniversalTime();
        var okno = await BeziciOknoAsync(zavodId, kdy, ct);
        var posledniRozprava = await PosledniRozpravaAsync(db, zavodId, ct);

        if (KonecDne.ProcNejde(
                zavod.Stav, zavod.Druh,
                KonecDne.JeDenRegaty(zavod.Datum, zavod.DatumKonce, kdy, okno is not null)) is { } nejde)
            return (null, nejde);

        var regataKonci = vstup.RegataKonci || KonecDne.JePosledniDen(zavod.Datum, zavod.DatumKonce, kdy);

        // <b>Zastaralý konec nesmí nic změnit</b> — mezitím přešla půlnoc
        // nebo začal nový den rozpravou. Jinak by odložil rozjížďky nového
        // dne a zkrátil jeho okno.
        if (!KonecDne.Plati(kdy, regataKonci, posledniRozprava, ted))
            return (null, $"Konec dne z {Vypsani.CasVPraze(kdy)} už neplatí — mezitím začal nový den. Nic se nezměnilo.");
        var uzPlati = KonecDne.Plati(zavod.KonecDneV, zavod.KonecDneRegataKonci, posledniRozprava, ted);

        // <b>Druhé klepnutí nic nepřidá</b> — ani druhý telefon, ani fronta,
        // která poslala podruhé, protože nevěděla, jestli to poprvé prošlo.
        // Jediné, co se smí stát, je povýšení dnešku na konec regaty.
        if (uzPlati && (zavod.KonecDneRegataKonci || !regataKonci))
        {
            // Druhé klepnutí od rozhodčího po pořadatelově konci dne ale
            // zamknout smí: zámek je jeho, ne konce dne.
            var zamcenoZnovu = rozhodci ? await ZamkniDojeteAsync(zavodId, kdo, ct) : [];
            if (zamcenoZnovu.Count > 0) await db.SaveChangesAsync(ct);
            await transakce.CommitAsync(ct);
            var (dojeta, _) = await DojeteAsync(zavodId, ct);
            return (Dto(zavod, posledniRozprava, ted, [], [], [], okno?.Konec, dojeta, zamcenoZnovu), null);
        }

        var rozjizdky = await db.Rozjizdky
            .Where(r => r.ZavodId == zavodId)
            .OrderBy(r => r.Cislo)
            .ToListAsync(ct);
        var sVysledky = (await db.Vysledky
                .Where(v => v.Rozjizdka!.ZavodId == zavodId)
                .Select(v => v.RozjizdkaId)
                .Distinct()
                .ToListAsync(ct))
            .ToHashSet();

        var trideni = rozjizdky
            .Select(r => (Rozjizdka: r, Nalozeni: KonecDne.Roztrid(
                new RozjizdkaPriKonciDne(r.Cislo, r.Stav, r.StartV, r.OpakovacOd, sVysledky.Contains(r.Id)),
                ted, zavod.DelkaProceduryMin)))
            .ToList();

        foreach (var (r, nalozeni) in trideni)
            if (KonecDne.ProcNejdeKvuliRozjizdce(r.Cislo, nalozeni) is { } brzdi) return (null, brzdi);

        var odlozene = new List<int>();
        var vyrazene = new List<Rozjizdka>();
        var zbylo = new List<int>();

        foreach (var (r, nalozeni) in trideni)
        {
            if (nalozeni == NalozeniPriKonciDne.Zbyla)
            {
                zbylo.Add(r.Cislo);
                continue;
            }
            if (nalozeni != NalozeniPriKonciDne.Cekajici) continue;

            if (regataKonci)
            {
                // Smí i rozhodčí (Workflow.ZrusitSmiIRozhodci, KonecDne.Smi).
                if (await vysledky.PrepniStavAsync(
                        r, StavVysledku.Eliminovano, KonecDne.DuvodVyrazeni(vstup.Duvod), spravce: false, ct, kdo: kdo)
                    is { } chyba)
                    return (null, $"Rozjížďku {r.Cislo} se nepovedlo vyřadit: {chyba}");
                vyrazene.Add(r);
            }
            else if (r.StartV is { } plan && plan >= Praha.PulnocPo(kdy))
            {
                // Plán na další den zůstává: konec „pro dnešek“ o půlnoci
                // vyprší a zítřejší start i nahrávání v T−20 platí dál.
            }
            else
            {
                // <b>Plánovaný čas padá jako u odložení</b> (ZPJ 27.3), jen bez
                // zprávy: další den by z něj byl zapomenutý čas v minulosti
                // a panel by rozjížďku schoval (`start.ts`) — rozhodčí by pak
                // ohlásil novou a odložená by zůstala viset.
                r.StartV = null;
                odlozene.Add(r.Cislo);
            }
        }

        var zamcene = rozhodci ? await ZamkniDojeteAsync(zavodId, kdo, ct) : [];

        if (!uzPlati)
        {
            zavod.KonecDneV = kdy;
            zavod.KonecDneKdoId = kdo;
            zavod.KonecDneDuvod = vstup.Duvod;
            // „Dnes už se nejede" pushem lodím na regatě — jen při prvním
            // vyhlášení, ne při zpřesnění na konec regaty.
            await new Upozorneni.UpozorneniSprava(db, cas).ZaradRegateAsync(
                zavodId, Upozorneni.Zpravy.DnesUzNe(vstup.Duvod, regataKonci), ct, spesne: true);
            zavod.KonecDneVyrazene = null;
            zavod.KonecDneOknoId = null;
            zavod.KonecDnePuvodniKonecOkna = null;
        }
        zavod.KonecDneRegataKonci = regataKonci;
        if (vyrazene.Count > 0)
            zavod.KonecDneVyrazene = [.. zavod.KonecDneVyrazene ?? [], .. vyrazene.Select(r => r.Id)];

        // <b>Okno se zkracuje, nezavírá</b> — viz KonecDne.RezervaNaNavrat.
        // Původní konec se pamatuje kvůli vrácení.
        if (okno is not null)
        {
            if (zavod.KonecDneOknoId != okno.Id)
            {
                zavod.KonecDneOknoId = okno.Id;
                zavod.KonecDnePuvodniKonecOkna = okno.TvrdyKonec;
            }
            okno.TvrdyKonec = KonecDne.ZkracenyKonec(okno.TvrdyKonec, ted);
        }

        var (maDojetou, maVerejnou) = await DojeteAsync(zavodId, ct);
        if (KonecDne.MaSeRegataUzavrit(zavod.Stav, regataKonci, maVerejnou))
        {
            zavod.Stav = StavZavodu.Odjety;
            zavod.UzavrenoKoncemDneV = ted;
        }

        okolnosti.Pripoj(
            zavodId, DruhRozhodnuti.KonecDne, kdo, vstup.Okolnosti,
            poznamka: Poznamka(regataKonci, vstup.Duvod, odlozene, vyrazene.Select(r => r.Cislo).ToList(), zbylo));

        await db.SaveChangesAsync(ct);
        await transakce.CommitAsync(ct);

        return (Dto(zavod, posledniRozprava, ted, odlozene, [.. vyrazene.Select(r => r.Cislo)], zbylo,
            okno?.Konec, maDojetou, zamcene), null);
    }

    /// <summary>
    /// Vezme konec dne zpět, do <see cref="KonecDne.LhutaVraceni"/>. Vrátí
    /// do programu rozjížďky, které vyřadil, a okno na původní konec.
    /// <para>
    /// <b>Stav regaty nevrací.</b> Odjetá zůstane odjetá: uzavírá se jen
    /// s veřejnými výsledky, a ty ji z poháru vyndat nemají
    /// (<see cref="Kalendar.ProcNejdeZpetZOdjete"/>). Jezdit se na odjeté
    /// regatě dá i tak. Odložené rozjížďce se čas nevrací — po čtvrthodině
    /// stejně neplatí a nový řekne rozhodčí.
    /// </para>
    /// </summary>
    public async Task<(KonecDneVraceniDto? Vraceni, string? Chyba)> VratAsync(
        int zavodId, Guid kdo, CancellationToken ct)
    {
        await using var transakce = await db.Database.BeginTransactionAsync(ct);
        var zavod = await ZamkniAsync(zavodId, ct);

        var ted = cas.GetUtcNow();
        var posledniRozprava = await PosledniRozpravaAsync(db, zavodId, ct);

        if (zavod.KonecDneV is not { } v
            || !KonecDne.Plati(v, zavod.KonecDneRegataKonci, posledniRozprava, ted))
        {
            await transakce.CommitAsync(ct);
            return (new KonecDneVraceniDto(false, "Konec dne neplatí, není co brát zpět."), null);
        }

        if (KonecDne.ProcNejdeVratit(v, ted) is { } pozde) return (null, pozde);

        var vracene = new List<int>();
        foreach (var id in zavod.KonecDneVyrazene ?? [])
        {
            var r = await db.Rozjizdky.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (r is not { StavVysledku: StavVysledku.Eliminovano }) continue;

            if (await vysledky.PrepniStavAsync(r, StavVysledku.Navrzeno, null, spravce: false, ct, kdo: kdo,
                    odvolaniKonceDne: true) is { } chyba)
                return (null, $"Rozjížďku {r.Cislo} se nepovedlo vrátit do programu: {chyba}");
            vracene.Add(r.Cislo);
        }

        // Okno, které mezitím uzavřel web, se znovu neotevírá: to udělal
        // člověk, až byli všichni v přístavu.
        if (zavod is { KonecDneOknoId: { } oknoId, KonecDnePuvodniKonecOkna: { } puvodni }
            && await db.Okna.FirstOrDefaultAsync(o => o.Id == oknoId, ct) is { ZavrenoV: null } okno
            && puvodni > okno.TvrdyKonec)
            okno.TvrdyKonec = puvodni;

        KonecDne.Zapomen(zavod);

        okolnosti.Pripoj(
            zavodId, DruhRozhodnuti.OdvolaniKonceDne, kdo, null,
            poznamka: $"Vrácen konec dne z {Vypsani.CasVPraze(v)}"
                      + (vracene.Count > 0 ? $"; zpět v programu: {string.Join(", ", vracene)}" : ""));

        await db.SaveChangesAsync(ct);
        await transakce.CommitAsync(ct);

        return (new KonecDneVraceniDto(
            true,
            vracene.Count switch
            {
                0 => "Konec dne je vzatý zpět. Pojede se dál.",
                1 => $"Konec dne je vzatý zpět, rozjížďka {vracene[0]} je zpátky v programu.",
                _ => $"Konec dne je vzatý zpět, rozjížďky {string.Join(", ", vracene)} jsou zpátky v programu.",
            }), null);
    }

    /// <summary>
    /// <b>Smí se teď startovat?</b> Volá se ze spuštění procedury a z padlého
    /// startu (<see cref="ZapisSprava"/>). Vrací větu odmítnutí, nebo
    /// <c>null</c>.
    /// </summary>
    /// <param name="kdy">Okamžik úkonu — stisk, ne doručení.</param>
    public static async Task<string?> ProcNejdeStartovatAsync(
        AppDbContext db, Zavod zavod, DateTimeOffset kdy, DateTimeOffset ted, CancellationToken ct)
    {
        // Bez konce dne se do databáze nechodí: tohle stojí v cestě každého
        // startu a konec dne je výjimka.
        if (zavod.KonecDneV is null) return null;

        return KonecDne.ProcNejdeStartovat(
            zavod.KonecDneV, zavod.KonecDneRegataKonci, await PosledniRozpravaAsync(db, zavod.Id, ct), kdy, ted);
    }

    /// <summary>Kdy se u regaty naposledy otevřelo okno — tedy kdy začal poslední den.</summary>
    public static Task<DateTimeOffset?> PosledniRozpravaAsync(AppDbContext db, int zavodId, CancellationToken ct) =>
        db.Okna
            .Where(o => o.ZavodId == zavodId)
            .MaxAsync(o => (DateTimeOffset?)o.OtevrenoV, ct);

    /// <summary>
    /// Zamkne řádek regaty a načte ho znovu, už pod zámkem — co se načetlo
    /// před ním, mohl mezitím přepsat druhý požadavek.
    /// </summary>
    private async Task<Zavod> ZamkniAsync(int zavodId, CancellationToken ct)
    {
        // Regata i rozjížďky, v pořadí, které drží všechny cesty (ZamekRegaty).
        await ZamekRegaty.ZamkniAsync(db, zavodId, ct);
        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        await db.Entry(zavod).ReloadAsync(ct);
        return zavod;
    }

    /// <summary>
    /// Okno, které u regaty právě běží. Bere to, které se otevřelo
    /// naposledy — dvě naráz by být neměla, ale kdyby, platí novější den.
    /// </summary>
    private async Task<OknoRegaty?> BeziciOknoAsync(int zavodId, DateTimeOffset ted, CancellationToken ct)
    {
        var okna = await db.Okna
            .Where(o => o.ZavodId == zavodId && o.OtevrenoV <= ted && o.TvrdyKonec > ted)
            .OrderByDescending(o => o.OtevrenoV)
            .ToListAsync(ct);
        return okna.FirstOrDefault(o => o.Bezi(ted));
    }

    /// <summary>
    /// Má regata dojetou započítanou rozjížďku s lodí v cíli — a je
    /// některá taková venku? <b>Dojetá je venku vždycky</b>, jako předběžná
    /// (<see cref="Uznani.Venku"/>); od revize průchodů (Z2, 6. 12. 2026)
    /// ji nikdo ručně nepouští, takže ptát se na <c>Publikovano</c> by
    /// regatu koncem dne neuzavřelo nikdy.
    /// </summary>
    private async Task<(bool Dojeta, bool Verejna)> DojeteAsync(int zavodId, CancellationToken ct)
    {
        var dojete = await db.Rozjizdky
            .Where(r => r.ZavodId == zavodId
                        && r.DoSerie
                        && r.Stav == StavRozjizdky.Dokoncena
                        && r.StavVysledku != StavVysledku.Eliminovano
                        && db.Vysledky.Any(v => v.RozjizdkaId == r.Id
                                                && (v.PoradiVCili != null || v.DojezdV != null)))
            .AnyAsync(ct);
        return (dojete, dojete);
    }

    /// <summary>
    /// <b>Zámek koncem dne</b> (ZAVER, bod 2): dojeté rozjížďky s otevřeným
    /// návrhem přepne na <c>Schvaleno</c>, bez čekání na lhůtu. Vrácené
    /// k revizi nechává — ty zamkne až uznání. Přes
    /// <see cref="VysledkySprava.PrepniStavAsync"/>, ať nevznikne druhá cesta.
    /// <para>
    /// <b>Rozhodnuto při stavbě:</b> „dojeté rozjížďky dne" jsou všechny
    /// dojeté s otevřeným návrhem, ne jen ty se startem dnes. Dojetá
    /// rozjížďka z minulého dne, kterou nikdo nezamkl, je tatáž díra.
    /// </para>
    /// </summary>
    private async Task<List<int>> ZamkniDojeteAsync(int zavodId, Guid kdo, CancellationToken ct)
    {
        var dojete = await db.Rozjizdky
            .Where(r => r.ZavodId == zavodId
                        && r.Stav == StavRozjizdky.Dokoncena
                        && r.StavVysledku == StavVysledku.Navrzeno)
            .OrderBy(r => r.Cislo)
            .ToListAsync(ct);

        var zamcene = new List<int>();
        foreach (var r in dojete)
            if (await vysledky.PrepniStavAsync(
                    r, StavVysledku.Schvaleno, null, spravce: false, ct, lhutaDrzi: false, kdo: kdo) is null)
                zamcene.Add(r.Cislo);
        return zamcene;
    }

    private static KonecDneDto Dto(
        Zavod zavod, DateTimeOffset? posledniRozprava, DateTimeOffset ted,
        IReadOnlyList<int> odlozene, IReadOnlyList<int> vyrazene, IReadOnlyList<int> zbylo,
        DateTimeOffset? oknoDo, bool maDojetou, IReadOnlyList<int>? zamcene = null) =>
        new(
            KonecDne.Verejne(zavod.KonecDneV, zavod.KonecDneDuvod, zavod.KonecDneRegataKonci, posledniRozprava, ted)!,
            odlozene, vyrazene, zbylo, oknoDo, zavod.Stav,
            KonecDne.Veta(zavod.KonecDneRegataKonci, odlozene, vyrazene, zbylo, oknoDo, zavod.Stav, maDojetou),
            zamcene ?? []);

    private static string Poznamka(
        bool regataKonci, DuvodKonceDne? duvod, IReadOnlyList<int> odlozene, IReadOnlyList<int> vyrazene,
        IReadOnlyList<int> zbylo)
    {
        var casti = new List<string> { regataKonci ? "Regata končí" : "Pro dnešek konec" };
        if (duvod is { } d) casti.Add(KonecDne.Nazev(d));
        if (odlozene.Count > 0) casti.Add($"odloženo: {string.Join(", ", odlozene)}");
        if (vyrazene.Count > 0) casti.Add($"vyřazeno: {string.Join(", ", vyrazene)}");
        if (zbylo.Count > 0) casti.Add($"zbylo: {string.Join(", ", zbylo)}");
        return string.Join(" · ", casti);
    }
}
