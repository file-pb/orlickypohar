namespace OrlickyPohar.Api.Features.Boje;

/// <summary>
/// Co prvek na trati je. <b>Start a cíl jsou dvě různé funkce</b>, ne jedna
/// „čára": tytéž dvě polohy můžou být ráno start a odpoledne cíl.
///
/// <para>
/// <b>Čísla se nemění, jména ano</b> (Filip, 9. 10. 2026). Výčet se ukládá
/// jako celé číslo, takže přejmenování nepotřebuje migraci — ale jde ven
/// v JSON jako jméno, takže je to změna kontraktu a klient se musí
/// přegenerovat.
/// </para>
/// </summary>
public enum TypPrvku
{
    /// <summary>
    /// Bóje, kterou se otáčí. Ponechává se stranou, kterou říká
    /// <see cref="StranaPrvku"/>. Dřív se jmenovala „značka".
    /// </summary>
    OtocnaBoje = 0,

    /// <summary>
    /// Dvě bóje, projíždí se mezi nimi; stranu si volí loď.
    /// <b>Může být i otočná</b> (Filip: <i>„brána je dobrá a může být
    /// i otočná"</i>).
    /// </summary>
    Brana = 1,

    /// <summary>
    /// Otočná a hned za ní malá odskoková bóje. Obě se ponechávají touž
    /// stranou a v řadě je to <b>jedno místo</b>, proto jeden prvek se
    /// dvěma konci. Odskok je tam proto, aby se u otočné lodě netlačily
    /// při ostrém obratu.
    /// </summary>
    Odskok = 2,

    /// <summary>
    /// Start: levobok, pravobok a směr. Nemusí to být pevná linie, viz
    /// <see cref="DruhStartu"/>. Dřív „startovní čára".
    /// </summary>
    Start = 3,

    /// <summary>Cíl: levá a pravá. Opačný průjezd se nepočítá.</summary>
    Cil = 4,

    /// <summary>
    /// Bóje, kterou se projíždí, ne otáčí. <b>Nemusí to být jen plavební
    /// dráha</b> (Filip): i bóje, kterou jsme postavili sami. Jakou
    /// stranou, závisí na směru průjezdu — táž bóje proto může být ve
    /// dvou prvcích s různou stranou, což <c>Poradi</c> schválně připouští.
    /// </summary>
    PrujezdniBoje = 5,

    /// <summary>
    /// Otočná zóna nebo linie mezi dvěma objekty — molo, značka, objekt
    /// na břehu, <b>i dráty vysokého napětí nad vodou</b> (Filip). Bóje
    /// to být nemusí ani na jednom konci.
    /// <para>
    /// <b>Linie se stačí dotknout</b> (Filip, 10. 10. 2026): odtud se taky
    /// vzala — *„někdy se řekne, že pod drátama VN se má závodník
    /// otočit"*. Nevolí se u ní bok ani směr.
    /// </para>
    /// </summary>
    OtocnaZona = 6,

    /// <summary>
    /// Brána, ve které se otáčí. Vjede se mezi bóje, otočí se a <b>branou
    /// se už v tom průjezdu nevrací</b> (Filip, 10. 10. 2026).
    ///
    /// <para>
    /// <b>Strana se nezapisuje.</b> Filip: *„u brány se tam branou vjede,
    /// ale stranu, okolo které točí — jestli si nakonec vybere tu levou
    /// bóji nebo pravou — volí loď. Prostě tou branou projede."* Od
    /// průjezdní <see cref="Brana"/> se tedy liší tím, <b>že</b> se v ní
    /// otáčí, ne kde — a proto to je vlastní typ, ne pole na bráně.
    /// </para>
    ///
    /// <para>
    /// Nová hodnota výčtu <b>nepotřebuje migraci</b>: sloupec <c>Typ</c> je
    /// <c>integer</c> a nikde na něm není check constraint. Jde ven v JSON
    /// jako jméno, takže je to změna kontraktu a klient se musí
    /// přegenerovat.
    /// </para>
    /// </summary>
    OtocnaBrana = 7,
}

/// <summary>
/// Kterým bokem lodi se prvek ponechává.
/// <para>
/// <b>Levobok a pravobok</b> (Filip, 9. 10. 2026). Dřív to byl opis
/// „ponechat po levé", který měl zabránit tomu, aby si někdo „objíždí se
/// levou" přečetl jako „točit doleva" — řešil to za cenu toho, že to
/// nebylo námořnicky. Čísla zůstala, mění se jen jména.
/// </para>
/// </summary>
public enum StranaPrvku
{
    /// <summary>Ponechat po levoboku.</summary>
    PoLeve = 0,

    /// <summary>Ponechat po pravoboku.</summary>
    PoPrave = 1,
}

/// <summary>
/// Čím je start vytyčený (Filip, 9. 10. 2026: <i>„start může být pevná
/// linie, ale také otevírající se brána za jedoucí startovací lodí jedoucí
/// po linii startu"</i>).
/// </summary>
public enum DruhStartu
{
    /// <summary>Pevná linie mezi dvěma konci.</summary>
    PevnaLinie = 0,

    /// <summary>
    /// Otevírající se brána: startuje se za startovací lodí, která jede po
    /// linii startu. Konce pak popisují, kudy ta linie vede, ne kde stojí
    /// branka — loď se po ní pohybuje.
    /// </summary>
    OtevirajiciSeBrana = 1,
}

/// <summary>
/// Světová strana. <b>Osm směrů, ne stupně</b> (Filip, 9. 10. 2026):
/// na vodě se člověk řídí rozhledem, a do poznámky stejně napíše
/// „startujeme na zámek".
/// </summary>
public enum SvetovaStrana
{
    S = 0,
    SV = 1,
    V = 2,
    JV = 3,
    J = 4,
    JZ = 5,
    Z = 6,
    SZ = 7,
}

/// <summary>
/// Jeden prvek trati: start, cíl, otočná či průjezdní bóje, brána,
/// odskok nebo otočná zóna.
///
/// <para>
/// <b>Prvek nese rozhodnutí, bóje zůstane měřením.</b> To je celé pravidlo
/// a plyne z něj zbytek: typ, pořadí, strana a směr jsou rozhodnutí
/// rozhodčího, a na nepřepisovaném záznamu měření by se daly změnit jedině
/// vyrobením pípnutí, které se nestalo.
/// </para>
///
/// <para>
/// <b>Prvek patří trati</b>, a tím se rozplétá, co plán říkal dvojím
/// způsobem. Text o tom, že celý řetěz přenastavení má dostat jedno
/// <c>PrvekId</c>, je starší než entita <see cref="Trat"/>. Dnes platí:
/// prvek ukazuje na <b>konkrétní záznamy bójí</b> a nemění je; historie
/// „téhož prvku v čase" je řetěz tratí, ne řetěz uvnitř prvku. Přestavba
/// zakládá novou trať a její prvky ukazují na bóje, které v tu chvíli stojí.
/// </para>
///
/// <para>
/// <b>Konec čáry nemusí být bóje.</b> Start i cíl se běžně vytyčí mezi bójí
/// a plavidlem komise nebo bodem na břehu. Druhý konec proto smí být jen
/// souřadnice — bez toho by pořadatel pípal neexistující bóji na pozici
/// lodi, tedy přesně to kódování do jména, které prvky ruší.
/// </para>
/// </summary>
public class PrvekTrati
{
    public int Id { get; set; }

    public int TratId { get; set; }
    public Trat? Trat { get; set; }

    public TypPrvku Typ { get; set; }

    /// <summary>
    /// Pořadí v trati. <b>Opakování je v pořádku</b> — trať
    /// <c>start → A → brána → A → brána → cíl</c> potřebuje tutéž značku
    /// dvakrát, a právě to pole <c>Poradi</c> na bóji neuneslo.
    /// </summary>
    public int Poradi { get; set; }

    /// <summary>Kterou stranou se ponechává. <c>null</c> znamená „neuvedeno".</summary>
    public StranaPrvku? Strana { get; set; }

    /// <summary>První konec. Vždycky bóje — prvek bez měření nedává smysl.</summary>
    public int BojeAId { get; set; }
    public Boje? BojeA { get; set; }

    /// <summary>Druhý konec, když je to bóje. U značky <c>null</c>.</summary>
    public int? BojeBId { get; set; }
    public Boje? BojeB { get; set; }

    /// <summary>
    /// Jméno prvního konce <b>v téhle trati</b>, když se liší od jména
    /// značky; <c>null</c> = platí jméno značky.
    /// <para>
    /// Záznam značky sdílí všechny trati regaty (klon kopíruje rozhodnutí,
    /// ne měření — <c>TratSprava</c>), takže jméno na něm by se změnilo
    /// i ve vzoru a v klonech. Klon je přitom kopie pro jednu rozjížďku
    /// bez vazby na vzor (Filip, 11. 12. 2026). Jméno proto patří prvku:
    /// výměna druhu ho přepíše jen tady a klon si ho při vzniku zkopíruje.
    /// </para>
    /// </summary>
    public string? NazevA { get; set; }

    /// <summary>Totéž pro druhý konec.</summary>
    public string? NazevB { get; set; }

    /// <summary>
    /// Jak se tenhle prvek má jet, řečeno slovy. <b>Vidí ji pořadatel
    /// i závodník</b> (Filip, 9. 10. 2026).
    /// <para>
    /// Je to <b>doplněk, ne náhrada</b> za stranu a směr. Vzniklo to
    /// z otázky, kam dát „po proudu / proti proudu": proud pravidlo není,
    /// rozhoduje strana a směr — ale věta <i>„první brána se projíždí po
    /// proudu"</i> se vymodelovat nedá a napsat musí jít. Co jde vyjádřit
    /// polem, do poznámky nepatří; obrazovka by pak ukazovala dvě pravdy.
    /// </para>
    /// </summary>
    public string? Poznamka { get; set; }

    /// <summary>
    /// Kterým směrem se startuje — světová strana. <b>Jen u startu.</b>
    /// Teprve s ním umí mapka nakreslit šipku průjezdu; bez něj by si ho
    /// musela vymyslet, a to je přesně ta lež, kvůli které prvky vznikly.
    /// </summary>
    public SvetovaStrana? Smer { get; set; }

    /// <summary>
    /// Čím je start vytyčený. <b>Jen u startu</b>, jinde <c>null</c>.
    /// </summary>
    public DruhStartu? DruhStartu { get; set; }

    /// <summary>
    /// Má prvek druhý konec? <b>Vždycky je to značka</b> — nebójový bod
    /// se od #209 ukládá jako její záznam a sloupce se souřadnicemi už
    /// neexistují.
    /// </summary>
    public bool MaDruhyKonec => BojeBId is not null;

    /// <summary>
    /// Klíč od klienta u prvku postaveného jedním požadavkem.
    /// <c>null</c> u všech, které založila obrazovka po krocích.
    ///
    /// <para>
    /// <b>Proč to musí být na prvku a ne jen v hlavičce požadavku.</b>
    /// Appka drží prvek ve frontě, dokud ho nemá kam odeslat, a na vodě
    /// se stává, že požadavek dojde a odpověď se ztratí. Telefon pak neví,
    /// jestli se prvek postavil, a pošle ho znovu — bez klíče by na trati
    /// vznikl dvakrát, se dvěma sadami značek, a nikdo by nepoznal, která
    /// z nich je ta ve vodě. Je to tatáž úvaha jako u nahrávání trasy:
    /// nic se nemaže, dokud to server nepotvrdí, a druhé poslání nesmí
    /// nic zdvojit.
    /// </para>
    /// </summary>
    public Guid? Klic { get; set; }
}

/// <summary>
/// Pravidla prvku. Čisté funkce — kolik konců který typ potřebuje a co se
/// nesmí pustit do přijaté trati.
/// </summary>
public static class Prvky
{
    public const int PopisNejvic = 60;

    /// <summary>
    /// Poznámka, jak prvek jet. Krátká schválně — čte se na vodě z telefonu
    /// a dlouhý odstavec tam nikdo nepřečte. Na delší vysvětlení je
    /// plachetní směrnice.
    /// </summary>
    public const int PoznamkaNejvic = 200;

    /// <summary>
    /// Potřebuje tenhle typ druhý konec? Jediné <b>jednokoncové</b> jsou
    /// otočná a průjezdní bóje — jeden kus plastu ve vodě. Odskok má dva
    /// konce schválně: je to otočná a hned za ní odskoková, dohromady
    /// jedno místo v řadě.
    /// </summary>
    public static bool Dvoukonec(TypPrvku typ) =>
        typ is not (TypPrvku.OtocnaBoje or TypPrvku.PrujezdniBoje);

    /// <summary>
    /// Uvádí se u tohohle typu strana? U otočné bóje, průjezdní bóje
    /// a odskoku ano — tam ji určuje rozhodčí. U brány si ji volí loď
    /// a u startu, cíle i otočné zóny rozhoduje směr průjezdu.
    /// <para>
    /// U průjezdní bóje závisí strana na směru, kterým se kolem pluje
    /// (Filip): táž bóje proto může být ve dvou prvcích s různou stranou.
    /// </para>
    /// <para>
    /// <b>Otočná brána tu schválně není</b> (Filip, 10. 10. 2026): i když se
    /// v ní otáčí, <i>„stranu, okolo které točí, volí loď"</i>. Zapsat ji
    /// by znamenalo vydávat za pravidlo něco, co je rozhodnutí posádky.
    /// </para>
    /// </summary>
    public static bool StranaPatri(TypPrvku typ) =>
        typ is TypPrvku.OtocnaBoje or TypPrvku.Odskok or TypPrvku.PrujezdniBoje;

    /// <summary>
    /// Proč prvek nejde uložit — nebo <c>null</c>.
    /// <para>
    /// <b>Neúplný prvek je horší než žádný:</b> půlka brány nakreslí na mapě
    /// bod tam, kde je průjezd, a loď k němu popluje.
    /// </para>
    /// </summary>
    public static string? ProcNejde(
        TypPrvku typ, int? bojeBId, double? sirka, double? delka, string? popis,
        StranaPrvku? strana, string? poznamka = null,
        SvetovaStrana? smer = null, DruhStartu? druhStartu = null)
    {
        // Směr průjezdu patří linii, a to startovní i cílové: mapka z něj
        // kreslí šipku a bez něj by si ji musela vymyslet. Dřív to pravidlo
        // mluvilo jen o startu, takže průvodce cíl nikdy neuložil — směr
        // u něj vybrat musí a server ho odmítal.
        if (smer is not null && typ is not (TypPrvku.Start or TypPrvku.Cil))
            return "Směr průjezdu se uvádí jen u startu a cíle.";

        // Čím je linie vytyčená, se ptá jen u startu. Cíl se neotevírá za
        // startovací lodí, takže tam ta volba nemá druhou možnost.
        if (druhStartu is not null && typ != TypPrvku.Start)
            return "Čím je start vytyčený, se uvádí jen u startu.";

        if (poznamka?.Trim().Length > PoznamkaNejvic)
            return $"Poznámka má nejvýš {PoznamkaNejvic} znaků. Na delší vysvětlení "
                   + "je plachetní směrnice.";

        var maBoji = bojeBId is not null;
        var maBod = sirka is not null && delka is not null;

        if (maBoji && maBod)
            return "Druhý konec je buď bóje, nebo bod — ne obojí.";

        if (Dvoukonec(typ))
        {
            if (!maBoji && !maBod)
                return "Tenhle prvek má dva konce. Vyber druhou bóji, nebo zadej bod "
                       + "(třeba plavidlo komise).";
            if (maBod && string.IsNullOrWhiteSpace(popis))
                return "Napiš, čím ten druhý konec je — „plavidlo komise“, „bod na břehu“. "
                       + "Bez toho se na vodě nepozná, kam se pluje.";
        }
        else if (maBoji || maBod)
        {
            return "Tenhle prvek je jedna bóje. Dva konce má start, cíl, brána, "
                   + "otočná brána, odskok a otočná linie.";
        }

        if (popis?.Trim().Length > PopisNejvic)
            return $"Popis konce má nejvýš {PopisNejvic} znaků.";

        if (strana is not null && !StranaPatri(typ))
            return "Strana se uvádí u otočné bóje, průjezdní bóje a odskoku. "
                   + "U brány — i té otočné — si ji volí loď, u startu a cíle "
                   + "rozhoduje směr průjezdu.";

        return null;
    }

    /// <summary>
    /// Kolik bodů se u tohohle typu pípá. <b>Táž otázka, na kterou odpovídá
    /// <c>TYPY</c> v průvodci</b> — jen tady je to pravidlo serveru, které
    /// klient obejít nemůže.
    /// </summary>
    public static int KolikBodu(TypPrvku typ) => Dvoukonec(typ) ? 2 : 1;

    /// <summary>
    /// Proč nejde postavit prvek, jehož značky se teprve zakládají — tedy
    /// celý prvek jedním požadavkem.
    ///
    /// <para>
    /// <b>Proti <see cref="ProcNejde"/> se liší jediným:</b> druhý konec
    /// ještě nemá id, protože vzniká spolu s prvkem. Ta funkce se ale
    /// u druhého konce ptá jen na to, <b>jestli</b> nějaký bude, ne které
    /// bóji patří, takže se jí dosadí zástupná hodnota a zbytek pravidel
    /// platí beze změny. Opsat je podruhé by znamenalo dva výklady téhož.
    /// </para>
    /// </summary>
    public static string? ProcNejdePostavit(
        TypPrvku typ, int pocetBodu, StranaPrvku? strana, string? poznamka = null,
        SvetovaStrana? smer = null, DruhStartu? druhStartu = null)
    {
        var kolik = KolikBodu(typ);
        if (pocetBodu != kolik)
            return kolik == 2
                ? "Tenhle prvek se staví ze dvou bodů — pípni oba konce."
                : "Tenhle prvek je jedna značka, takže se staví z jednoho bodu.";

        return ProcNejde(
            typ, kolik == 2 ? ZastupneId : null, null, null, null, strana, poznamka,
            smer, druhStartu);
    }

    /// <summary>
    /// Zástupné id druhého konce pro <see cref="ProcNejdePostavit"/>. Nikdy
    /// se neuloží — do databáze jde až id značky, která se tím požadavkem
    /// založí.
    /// </summary>
    private const int ZastupneId = -1;
}
