using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Boje;

/// <summary>
/// Bod prvku. <b>Vždycky záznam značky</b> — bóje, plavidlo i objekt na
/// břehu (Filip, 10. 10. 2026). Značení jde s ním, protože jen podle něj
/// se pozná, co na tom místě vlastně je: plavidlo ani molo nemají barvu
/// ani tvar, takže bez něj by to byl bezejmenný bod.
/// </summary>
public record KonecBojeDto(
    int Id,
    string Nazev,
    double Sirka,
    double Delka,
    /// <summary>
    /// Čím se ta poloha pořídila. <b>Povinné schválně</b> (nález C druhého
    /// konzilia, 21. 11. 2026): řádka trati i detail prvku musí umět říct
    /// <i>změřeno telefonem</i> proti <i>odečteno z mapy</i>, a výchozí
    /// hodnota by na to odpověděla nepravdou tiše.
    /// </summary>
    ZdrojPolohy Zdroj,
    DruhZnaceni? Znaceni = null,
    /// <summary>Barva značky; <c>null</c> znamená „neuvedeno", ne žlutá.</summary>
    BarvaBoje? Barva = null,
    /// <summary>Tvar značky; <c>null</c> znamená „neuvedeno".</summary>
    TvarBoje? Tvar = null,
    /// <summary>
    /// Kolik je u té značky fotek. Počet, ne seznam: řádka z něj potřebuje
    /// jedinou věc — jestli stav <i>chybí fotka</i> vůbec vznikne —, a celé
    /// adresy by seznam prvků nafoukly o data, která nikdo nezobrazí.
    /// </summary>
    int Fotek = 0);

/// <summary>Prvek trati, jak ho vidí správa.</summary>
public record PrvekDto(
    int Id,
    TypPrvku Typ,
    int Poradi,
    StranaPrvku? Strana,
    string? Poznamka,
    KonecBojeDto A,
    KonecBojeDto? B,
    /// <summary>Jen u startu: světová strana, kterou se startuje.</summary>
    SvetovaStrana? Smer = null,
    /// <summary>Jen u startu: pevná linie, nebo otevírající se brána.</summary>
    DruhStartu? DruhStartu = null);

/// <summary>Co přijde při zakládání nebo úpravě prvku.</summary>
public record PrvekVstup(
    TypPrvku Typ,
    /// <summary>
    /// Kolikátý je prvek v trati. <b>Platí jen při úpravě</b> — při zakládání
    /// si pořadí určuje server a tahle hodnota se ignoruje, protože klient
    /// počítá z toho, co měl zrovna načtené, a to bývá o krok pozadu.
    /// </summary>
    int Poradi,
    int BojeAId,
    int? BojeBId = null,
    double? KonecBSirka = null,
    double? KonecBDelka = null,
    string? KonecBPopis = null,
    StranaPrvku? Strana = null,
    string? Poznamka = null,
    SvetovaStrana? Smer = null,
    DruhStartu? DruhStartu = null,
    /// <summary>
    /// Čím je ten nebójový bod značený — plavidlo, objekt na břehu. Vznikne
    /// z něj záznam značky, takže značení patří k němu, ne k prvku.
    /// <para>Stojí na konci schválně: vložené doprostřed by rozbilo poziční volání.</para>
    /// </summary>
    DruhZnaceni? KonecBZnaceni = null,
    /// <summary>
    /// Nové jméno značky na konci A, když se prvek mění tak, že staré jméno
    /// lže — „brána 3 první konec“ u prvku, který je teď otočná (Filip,
    /// 11. 12. 2026: <i>„nesmí to být matoucí, určitě je potřeba
    /// přejmenovat“</i>). <b>Platí jen při úpravě</b> a jen u značky, která
    /// nepatří žádnému jinému prvku regaty, ani v jiné trati: sdílená
    /// značka by se přejmenovala i tam, kde jméno sedí. <c>null</c> = beze změny.
    /// </summary>
    string? NazevA = null,
    /// <summary>Totéž pro konec B.</summary>
    string? NazevB = null);

/// <summary>
/// Jeden bod prvku, který se staví zároveň s ním. <b>Je to pípnutí</b> —
/// tytéž údaje, která nese <see cref="PipnutiVstup"/>, protože i tady
/// vznikne záznam značky a platí na něj tatáž pravidla.
///
/// <para>
/// <b>Čas z telefonu je tu důležitější než u pípnutí po krocích.</b> Prvek
/// z fronty dorazí, až telefon chytí síť, takže serverový čas zápisu by
/// byl čas nahrání. <see cref="Spolecne.CasKlienta"/> rozhodne, jestli se
/// čas z telefonu vezme.
/// </para>
/// </summary>
public record BodPrvkuVstup(
    string? Nazev,
    double Sirka,
    double Delka,
    double? PresnostM = null,
    ZdrojPolohy? Zdroj = null,
    BarvaBoje? Barva = null,
    TvarBoje? Tvar = null,
    DruhZnaceni? Znaceni = null,
    string? Popis = null,
    DateTimeOffset? PostavenaV = null);

/// <summary>
/// Celý prvek i se svými značkami, jedním požadavkem.
///
/// <para>
/// <b>Proč to existuje.</b> Po krocích se prvek skládá ze serverových id:
/// pípni bóji, přečti id, pípni druhou, přečti id, pošli prvek. Taková
/// sekvence se nedá podržet ve frontě, protože každý krok čeká na odpověď
/// toho předchozího — a appka u vody signál nemá. Když se navíc přeruší
/// uprostřed, zůstane ve vodě značka, kterou žádný prvek nepoužívá, a
/// stavitel je mezitím o kilometr dál.
/// </para>
///
/// <para>
/// <b>Pořadí ani jména nejsou na vstupu.</b> Pořadí na trati počítá server
/// pod touž transakcí, která prvek ukládá — klient počítá z toho, co měl
/// zrovna načtené, a to bývá o krok pozadu. Jména bodů si průvodce skládá
/// z typu a pořadí, takže je posílá, ale nic nového nevymýšlí.
/// </para>
/// </summary>
/// <param name="Klic">
/// Klíč vyrobený v telefonu, aby opakované odeslání téhož prvku nepostavilo
/// dva. <b>Povinný</b>: bez něj je požadavek, který se dá opakovat, past.
/// </param>
public record PostavPrvekVstup(
    Guid Klic,
    TypPrvku Typ,
    IReadOnlyList<BodPrvkuVstup> Body,
    StranaPrvku? Strana = null,
    string? Poznamka = null,
    SvetovaStrana? Smer = null,
    DruhStartu? DruhStartu = null);

/// <summary>
/// Prvky trati: čára, brána, odskok a značka.
///
/// <para>
/// <b>Zámek platí i na prvky.</b> Prvek je rozhodnutí o trati — typ, pořadí,
/// strana —, takže do přijaté trati se jím sahat nesmí o nic víc než
/// pípnutím. Kdyby to šlo, dala by se veřejně vydaná trať přeskládat pod
/// lodí, která podle ní pluje, aniž by se o tom venku vědělo.
/// </para>
///
/// <para>
/// <b>Konce musí být bóje té regaty, a stojící.</b> Prvek ukazující na
/// sebranou bóji by kreslil průjezd kolem něčeho, co leží na břehu.
/// </para>
/// </summary>
public class PrvkySprava(AppDbContext db, TratSprava trate, TimeProvider cas)
{
    /// <summary>Prvky trati v pořadí. Bez trati prázdno, ne chyba.</summary>
    public async Task<List<PrvekDto>> SeznamAsync(
        int zavodId, CancellationToken ct, int? tratId = null)
    {
        // Bez vybrané trati platí dohad „nejnovější" jako dřív; s vybranou
        // se vydá právě ona. Cizí id vrátí prázdno, ne jinou trať.
        if (await trate.VybranaAsync(zavodId, tratId, ct) is not { } trat) return [];

        return await db.PrvkyTrati
            .Where(p => p.TratId == trat.Id)
            .OrderBy(p => p.Poradi).ThenBy(p => p.Id)
            .Select(p => new PrvekDto(
                p.Id, p.Typ, p.Poradi, p.Strana, p.Poznamka,
                new KonecBojeDto(
                    p.BojeA!.Id, p.BojeA.Nazev, p.BojeA.Sirka, p.BojeA.Delka, p.BojeA.Zdroj,
                    p.BojeA.Znaceni, p.BojeA.Barva, p.BojeA.Tvar, p.BojeA.Fotky.Count),
                p.BojeB == null
                    ? null
                    : new KonecBojeDto(
                        p.BojeB.Id, p.BojeB.Nazev, p.BojeB.Sirka, p.BojeB.Delka, p.BojeB.Zdroj,
                        p.BojeB.Znaceni, p.BojeB.Barva, p.BojeB.Tvar, p.BojeB.Fotky.Count),
                p.Smer, p.DruhStartu))
            .ToListAsync(ct);
    }

    /// <summary>
    /// Založí prvek. Vrací ho, nebo důvod, proč to nejde.
    ///
    /// <para>
    /// <b>Pořadí určuje server, ne klient</b> (15. 10. 2026). Nový prvek jde
    /// vždycky na konec trati. Dokud si ho počítala obrazovka z délky
    /// seznamu, který měla načtený, stačilo, aby se mezi pípnutím a
    /// dokončením prvku překreslila s prázdným seznamem — a cíl postavený
    /// jako poslední dostal jedničku, takže se trať četla
    /// <c>start → cíl → otočka</c>. Číslo musí vzniknout tam, kde je vidět
    /// celá trať, a pod touž transakcí, která prvek ukládá.
    /// </para>
    /// </summary>
    public async Task<(PrvekDto? Prvek, string? Chyba)> ZalozAsync(
        int zavodId, PrvekVstup vstup, Guid kdo, CancellationToken ct, int? tratId = null)
    {
        if (await ProcNejdeAsync(zavodId, vstup, ct, tratId) is { } chyba) return (null, chyba);

        var trat = await trate.VybranaAsync(zavodId, tratId, ct);
        var bojeBId = await ZaznamBoduAsync(zavodId, vstup, kdo, ct);
        var prvek = new PrvekTrati { TratId = trat!.Id };
        Napln(prvek, vstup, bojeBId, await DalsiPoradiAsync(trat.Id, ct));

        db.PrvkyTrati.Add(prvek);
        await db.SaveChangesAsync(ct);

        return (await JedenAsync(prvek.Id, ct), null);
    }

    /// <summary>
    /// Postaví prvek i s jeho značkami <b>jednou transakcí</b>. Vrací prvek,
    /// důvod proč to nejde, a jestli to bylo opakované odeslání téhož klíče.
    ///
    /// <para>
    /// <b>Buď celý prvek, nebo nic.</b> To je ten rozdíl proti stavbě po
    /// krocích: neúplný prvek nechá ve vodě značku, kterou nikdo nepoužívá,
    /// a veřejná trať o ní pak musí říct „stojí mimo trať". Stavitel na
    /// motoráku to nemá jak dohnat.
    /// </para>
    ///
    /// <para>
    /// <b>Opakované odeslání nic nezdvojí.</b> Prvek nese klíč od klienta
    /// a je nad ním unikátní index, takže druhé poslání po ztracené
    /// odpovědi vrátí týž prvek. Souběh dvou stejných požadavků skončí na
    /// indexu, ne na kontrole v paměti — mezi čtením a zápisem je jinak
    /// mezera, do které se druhý vejde.
    /// </para>
    ///
    /// <para>
    /// <b>Značky se zakládají, nepřebírají.</b> Kdo chce prvek nad bójemi,
    /// které už stojí, má <see cref="ZalozAsync"/> — tohle je cesta pro
    /// stavitele, který právě pípl.
    /// </para>
    /// </summary>
    public async Task<(PrvekDto? Prvek, string? Chyba, bool Opakovane)> PostavAsync(
        int zavodId, PostavPrvekVstup vstup, Guid kdo, CancellationToken ct, int? tratId = null)
    {
        if (vstup.Klic == Guid.Empty)
            return (null, "Prvek postavený jedním požadavkem musí mít klíč, "
                          + "jinak by ho opakované odeslání postavilo dvakrát.", false);

        if (vstup.Body is null || vstup.Body.Count == 0)
            return (null, "Prvek bez jediného bodu se postavit nedá.", false);

        // Nejdřív se zeptáme, jestli už tu ten klíč není. Nestačí to —
        // souběh dvou stejných požadavků projde oběma kontrolami —, ale
        // ušetří to obvyklý případ, kdy telefon jen posílá znovu, protože
        // se ztratila odpověď.
        var (hotovy, cizi) = await PodleKliceAsync(zavodId, vstup.Klic, ct);
        if (cizi) return (null, "Ten klíč už patří prvku jiné regaty.", false);
        if (hotovy is not null) return (hotovy, null, true);

        if (Prvky.ProcNejdePostavit(
                vstup.Typ, vstup.Body.Count, vstup.Strana, vstup.Poznamka, vstup.Smer,
                vstup.DruhStartu) is { } chybaPrvku)
            return (null, chybaPrvku, false);

        // Pravidla pípnutí platí beze změny: přesnost nad sto metrů, poloha
        // mimo meze, barva u plavidla. Opsat je sem by znamenalo dva
        // výklady téhož, takže se každý bod zkontroluje jako pípnutí.
        foreach (var bod in vstup.Body)
            if (Pipnuti.ProcNejde(JakoPipnuti(bod)) is { } chybaBodu)
                return (null, chybaBodu, false);

        await using var transakce = await db.Database.BeginTransactionAsync(ct);

        if (await trate.ProcNejdeStavetAsync(zavodId, ct, tratId) is { } zamceno)
            return (null, zamceno, false);

        // Stavba začíná první značkou, stejně jako u pípnutí — bez téhle
        // věty by první prvek regaty neměl do čeho spadnout. S vybranou
        // tratí se nic nezakládá: cizí id má vrátit chybu, ne novou trať.
        var trat = tratId is null
            ? await trate.ZalozPokudChybiAsync(zavodId, ct)
            : await trate.VybranaAsync(zavodId, tratId, ct);

        if (trat is null) return (null, "Taková trať u téhle regaty není.", false);
        await db.SaveChangesAsync(ct);

        var ted = cas.GetUtcNow();
        // Pořadí značek se počítá jednou a pak se zvyšuje: každý dotaz zvlášť
        // by oběma koncům brány dal totéž číslo, protože ani jeden z nich
        // v tu chvíli ještě není uložený.
        var poradiZnacky = await DalsiPoradiZnackyAsync(zavodId, ct);
        var znacky = new List<Boje>();

        foreach (var bod in vstup.Body)
        {
            var (postaveno, posun) = Spolecne.CasKlienta.Kdy(bod.PostavenaV, ted);
            var znacka = new Boje
            {
                ZavodId = zavodId,
                Nazev = bod.Nazev!.Trim(),
                Poradi = poradiZnacky++,
                Sirka = bod.Sirka,
                Delka = bod.Delka,
                PresnostM = bod.PresnostM,
                Zdroj = bod.Zdroj ?? ZdrojPolohy.Telefon,
                Barva = bod.Barva,
                Tvar = bod.Tvar,
                Znaceni = bod.Znaceni,
                Popis = string.IsNullOrWhiteSpace(bod.Popis) ? null : bod.Popis.Trim(),
                PostavenaV = postaveno,
                ZapsanaV = ted,
                PosunCasu = posun,
                PostavilId = kdo,
            };

            znacky.Add(znacka);
            db.Boje.Add(znacka);
        }

        var prvek = new PrvekTrati
        {
            TratId = trat.Id,
            Typ = vstup.Typ,
            Poradi = await DalsiPoradiAsync(trat.Id, ct),
            Strana = vstup.Strana,
            Poznamka = string.IsNullOrWhiteSpace(vstup.Poznamka) ? null : vstup.Poznamka.Trim(),
            Smer = vstup.Smer,
            DruhStartu = vstup.DruhStartu,
            Klic = vstup.Klic,
            BojeA = znacky[0],
            BojeB = znacky.Count > 1 ? znacky[1] : null,
        };

        db.PrvkyTrati.Add(prvek);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Souběh: druhý požadavek s týmž klíčem doběhl první a zarazil
            // ho unikátní index. Transakce se zahodí i se značkami, které
            // v ní vznikly, a vrátí se prvek, který uspěl — pro telefon je
            // to táž odpověď jako napoprvé.
            await transakce.RollbackAsync(ct);
            var (zavedeny, _) = await PodleKliceAsync(zavodId, vstup.Klic, ct);
            if (zavedeny is not null) return (zavedeny, null, true);

            // Jiná vada zápisu. Spolknout ji tady by znamenalo tvrdit, že
            // prvek stojí, i když nestojí.
            throw;
        }

        await transakce.CommitAsync(ct);
        return (await JedenAsync(prvek.Id, ct), null, false);
    }

    /// <summary>
    /// Prvek s tímhle klíčem, pokud už existuje. Druhá položka říká, že
    /// klíč patří <b>jiné regatě</b> — takový prvek se vrátit nesmí, i když
    /// se klíč trefil.
    /// </summary>
    private async Task<(PrvekDto? Prvek, bool Cizi)> PodleKliceAsync(
        int zavodId, Guid klic, CancellationToken ct)
    {
        var nalez = await db.PrvkyTrati
            .Where(p => p.Klic == klic)
            .Select(p => new { p.Id, Zavod = p.Trat!.ZavodId })
            .FirstOrDefaultAsync(ct);

        if (nalez is null) return (null, false);
        if (nalez.Zavod != zavodId) return (null, true);

        return (await JedenAsync(nalez.Id, ct), false);
    }

    /// <summary>Bod prvku jako pípnutí, aby se pravidla nečetla dvakrát.</summary>
    private static PipnutiVstup JakoPipnuti(BodPrvkuVstup b) => new(
        b.Nazev, 0, b.Sirka, b.Delka, b.PresnostM, null, b.Zdroj, b.Barva, b.Tvar,
        b.Znaceni, b.Popis, b.PostavenaV);

    /// <summary>Za poslední stojící značku regaty, stejně jako u pípnutí.</summary>
    private async Task<int> DalsiPoradiZnackyAsync(int zavodId, CancellationToken ct) =>
        (await db.Boje
            .Where(b => b.ZavodId == zavodId && b.NahrazenaV == null && b.SebranaV == null)
            .MaxAsync(b => (int?)b.Poradi, ct) ?? 0) + 1;

    /// <summary>Přepíše prvek. Vrací ho, nebo důvod, proč to nejde.</summary>
    public async Task<(PrvekDto? Prvek, string? Chyba)> UpravAsync(
        int zavodId, int prvekId, PrvekVstup vstup, Guid kdo, CancellationToken ct,
        int? tratId = null)
    {
        if (await ProcNejdeAsync(zavodId, vstup, ct, tratId) is { } chyba) return (null, chyba);

        // Pořadí se ověřuje jen tady: při zakládání ho server počítá sám,
        // takže by se kontrolovalo číslo, které stejně nikdo nepoužije.
        if (vstup.Poradi <= 0) return (null, "Pořadí v trati začíná jedničkou.");

        if (await NajdiAsync(zavodId, prvekId, ct, tratId) is not { } prvek)
            return (null, "Takový prvek na téhle trati není.");

        // Úprava, která by z bodu udělala další záznam, i když prvek už
        // jednu značku na druhém konci má. Tiché zdvojení by nechalo ve
        // vodě značku, kterou nikdo nepostavil, a tiché zahození bodu by
        // zase zapřelo, co uživatel poslal — tak se to řekne nahlas.
        // Web tuhle cestu nevolá, prvky jen zakládá a maže.
        if (prvek.BojeBId is not null && vstup.BojeBId is null
            && vstup.KonecBSirka is not null && vstup.KonecBDelka is not null)
            return (null, "Tenhle prvek už má druhý konec jako značku. Vyber značku, "
                          + "nebo prvek smaž a postav znovu.");

        foreach (var jmeno in new[] { vstup.NazevA, vstup.NazevB })
            if (jmeno is not null && string.IsNullOrWhiteSpace(jmeno))
                return (null, "Jméno značky nesmí být prázdné.");
            else if (jmeno?.Trim().Length > Pipnuti.NazevNejvic)
                return (null, $"Jméno bóje má nejvýš {Pipnuti.NazevNejvic} znaků.");

        var bojeBId = await ZaznamBoduAsync(zavodId, vstup, kdo, ct);
        Napln(prvek, vstup, bojeBId, vstup.Poradi);
        await PrejmenujAsync(zavodId, prvek.Id, vstup.BojeAId, vstup.NazevA, ct);
        if (bojeBId is { } b) await PrejmenujAsync(zavodId, prvek.Id, b, vstup.NazevB, ct);
        await db.SaveChangesAsync(ct);

        return (await JedenAsync(prvek.Id, ct), null);
    }

    /// <summary>
    /// Přejmenuje značku prvku, <b>jen když nepatří jinému prvku regaty</b>
    /// (v kterékoliv trati — klon trati značky sdílí). Sdílenou tiše nechá:
    /// její jméno sedí aspoň v jednom dalším prvku a appka to ví, posílá
    /// jména jen pro značky, které v její trati nikdo jiný nemá.
    /// <para>
    /// Jméno se do 11. 12. 2026 po zápisu nepřepisovalo, protože záznam
    /// značky je měření. Jméno ale měřením není — skládá ho průvodce
    /// z druhu a pořadí prvku —, a po výměně druhu by lhalo.
    /// </para>
    /// </summary>
    private async Task PrejmenujAsync(
        int zavodId, int prvekId, int bojeId, string? nazev, CancellationToken ct)
    {
        if (nazev is null) return;
        var sdilena = await db.PrvkyTrati.AnyAsync(
            p => p.Id != prvekId && p.Trat!.ZavodId == zavodId
                 && (p.BojeAId == bojeId || p.BojeBId == bojeId), ct);
        if (sdilena) return;

        var boje = await db.Boje.FirstOrDefaultAsync(x => x.Id == bojeId && x.ZavodId == zavodId, ct);
        if (boje is not null) boje.Nazev = nazev.Trim();
    }

    /// <summary>
    /// Nebójový bod se zapíše jako <b>záznam značky</b> (Filip, 10. 10. 2026:
    /// <i>„cíl mezi lodí a molem je dost pravděpodobný“</i>). Vrací id značky
    /// pro druhý konec, nebo <c>BojeBId</c> ze vstupu, když bóje přišla.
    ///
    /// <para>
    /// <b>Zdroj je mapa, ne telefon.</b> Jsou to opsané souřadnice, které
    /// nikdo neměřil, takže přesnost zůstane prázdná — jinak by v záznamu
    /// stálo číslo bez měření.
    /// </para>
    ///
    /// <para>
    /// <b>Značení se nedoplňuje.</b> Když ho vstup neřekne, zůstane prázdné:
    /// z popisu „plavidlo komise“ by se dalo hádat, ale hádat se v záznamu
    /// nemá.
    /// </para>
    /// </summary>
    private async Task<int?> ZaznamBoduAsync(
        int zavodId, PrvekVstup v, Guid kdo, CancellationToken ct)
    {
        if (v.BojeBId is not null) return v.BojeBId;
        if (v.KonecBSirka is not { } sirka || v.KonecBDelka is not { } delka) return null;

        var poradi = await DalsiPoradiZnackyAsync(zavodId, ct);

        var znacka = new Boje
        {
            ZavodId = zavodId,
            Nazev = v.KonecBPopis!.Trim(),
            Poradi = poradi,
            Sirka = sirka,
            Delka = delka,
            Zdroj = ZdrojPolohy.Mapa,
            Znaceni = v.KonecBZnaceni,
            PostavenaV = cas.GetUtcNow(),
            PostavilId = kdo,
        };

        db.Boje.Add(znacka);
        await db.SaveChangesAsync(ct);
        return znacka.Id;
    }

    /// <summary>Smaže prvek. Vrací důvod, proč to nejde — nebo <c>null</c>.</summary>
    public async Task<string?> SmazAsync(
        int zavodId, int prvekId, CancellationToken ct, int? tratId = null)
    {
        if (await trate.ProcNejdeStavetAsync(zavodId, ct, tratId) is { } zamceno) return zamceno;

        if (await NajdiAsync(zavodId, prvekId, ct, tratId) is not { } prvek)
            return "Takový prvek na téhle trati není.";

        // Prvek se maže doopravdy, na rozdíl od bóje. Není to měření, je to
        // rozhodnutí — a špatně zadané rozhodnutí nemá cenu držet v historii.
        db.PrvkyTrati.Remove(prvek);
        await db.SaveChangesAsync(ct);
        return null;
    }

    private async Task<string?> ProcNejdeAsync(
        int zavodId, PrvekVstup v, CancellationToken ct, int? tratId = null)
    {
        // <b>Zámek se ptá té trati, do které se sahá</b>, ne nejnovější.
        // Jinak by šlo přeskládat veřejně vydanou trať pod lodí, která
        // podle ní pluje — přesně to, proti čemu stojí hlavička téhle
        // třídy (testovací session, 16. 10. 2026).
        if (await trate.ProcNejdeStavetAsync(zavodId, ct, tratId) is { } zamceno) return zamceno;
        if (await trate.VybranaAsync(zavodId, tratId, ct) is null)
            return "Tahle regata zatím nemá ani jednu bóji, takže ani trať.";

        if (Prvky.ProcNejde(
                v.Typ, v.BojeBId, v.KonecBSirka, v.KonecBDelka, v.KonecBPopis, v.Strana,
                v.Poznamka, v.Smer, v.DruhStartu) is { } chyba)
            return chyba;

        if (v.BojeAId == v.BojeBId) return "Oba konce nemůžou být tatáž bóje.";

        if (await StojiAsync(zavodId, v.BojeAId, ct) is { } prvni) return prvni;
        if (v.BojeBId is { } b && await StojiAsync(zavodId, b, ct) is { } druhy) return druhy;

        return null;
    }

    /// <summary>Stojí ta bóje u téhle regaty? Jinak důvod, proč ne.</summary>
    private async Task<string?> StojiAsync(int zavodId, int bojeId, CancellationToken ct)
    {
        var boje = await db.Boje
            .Where(b => b.Id == bojeId && b.ZavodId == zavodId)
            .Select(b => new { b.NahrazenaV, b.SebranaV })
            .FirstOrDefaultAsync(ct);

        if (boje is null) return "Taková bóje u téhle regaty není.";
        if (boje.SebranaV is not null)
            return "Ta bóje je sebraná z vody, takže k prvku na trati patřit nemůže.";
        if (boje.NahrazenaV is not null)
            return "Ta bóje je přenastavená. Vyber tu, která na trati stojí teď.";

        return null;
    }

    private static void Napln(PrvekTrati prvek, PrvekVstup v, int? bojeBId, int poradi)
    {
        prvek.Typ = v.Typ;
        prvek.Poradi = poradi;
        prvek.Strana = v.Strana;
        prvek.Poznamka = string.IsNullOrWhiteSpace(v.Poznamka) ? null : v.Poznamka.Trim();
        prvek.BojeAId = v.BojeAId;
        prvek.BojeBId = bojeBId;

        prvek.Smer = v.Smer;
        prvek.DruhStartu = v.DruhStartu;
    }

    /// <summary>
    /// Za poslední prvek trati — stejně jako pípnutí jde za poslední značku.
    /// <para>
    /// Bere se <b>nejvyšší pořadí</b>, ne počet prvků: čísla se smějí
    /// opakovat (trať, která jede tutéž bóji dvakrát, to potřebuje), takže
    /// počet by u takové trati vrátil číslo, které už někdo má.
    /// </para>
    /// </summary>
    private async Task<int> DalsiPoradiAsync(int tratId, CancellationToken ct) =>
        (await db.PrvkyTrati
            .Where(p => p.TratId == tratId)
            .MaxAsync(p => (int?)p.Poradi, ct) ?? 0) + 1;

    /// <summary>
    /// Prvek regaty, volitelně omezený na jednu trať.
    /// <para>
    /// <b>Bez omezení hledá napříč tratěmi</b>, a to stačilo, dokud měla
    /// regata jednu. Od chvíle, kdy má každá rozjížďka svou, by se tím
    /// dal smazat prvek zamčené trati pod záminkou odemčené jiné.
    /// </para>
    /// </summary>
    private Task<PrvekTrati?> NajdiAsync(
        int zavodId, int prvekId, CancellationToken ct, int? tratId = null) =>
        db.PrvkyTrati.FirstOrDefaultAsync(
            p => p.Id == prvekId && p.Trat!.ZavodId == zavodId
                 && (tratId == null || p.TratId == tratId), ct);

    private async Task<PrvekDto?> JedenAsync(int prvekId, CancellationToken ct) =>
        await db.PrvkyTrati
            .Where(p => p.Id == prvekId)
            .Select(p => new PrvekDto(
                p.Id, p.Typ, p.Poradi, p.Strana, p.Poznamka,
                new KonecBojeDto(
                    p.BojeA!.Id, p.BojeA.Nazev, p.BojeA.Sirka, p.BojeA.Delka, p.BojeA.Zdroj,
                    p.BojeA.Znaceni, p.BojeA.Barva, p.BojeA.Tvar, p.BojeA.Fotky.Count),
                p.BojeB == null
                    ? null
                    : new KonecBojeDto(
                        p.BojeB.Id, p.BojeB.Nazev, p.BojeB.Sirka, p.BojeB.Delka, p.BojeB.Zdroj,
                        p.BojeB.Znaceni, p.BojeB.Barva, p.BojeB.Tvar, p.BojeB.Fotky.Count),
                p.Smer, p.DruhStartu))
            .FirstOrDefaultAsync(ct);
}
