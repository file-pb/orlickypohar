using OrlickyPohar.Api.Features.Appka;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;

namespace OrlickyPohar.Api.Features.Klice;

/// <summary>
/// Mobilní klíč k lodi — telefon, který smí posílat polohy.
/// <para>
/// <b>Není to přihlášení, je to oprávnění</b> (Filip, 21. 10. 2026):
/// *„tím se může spárovat jako mobilním klíčem ke své lodi a webu"*.
/// Identitu posádce potvrzuje kapitán tím, že jí dá QR; systém nemusí
/// ověřovat, kdo ten člověk je. Je to delegovaná důvěra, stejná jako když
/// někdo dá klíč od loděnice.
/// </para>
/// <para>
/// <b>Klíč říká kdo, okno regaty říká kdy.</b> Platí k lodi trvale, protože
/// posádka se přes sezónu nemění každý závod a párovat se před každou
/// regatou by byl přesně ten opruz, kterému se máme vyhnout.
/// </para>
/// <para>
/// <b>Přes klíč chodí i kapitán.</b> Nahrávání trasy jde vždycky touhle
/// cestou, ať telefon drží kdokoli; účet slouží ke správě, webu a
/// komunikaci. Dvě různé cesty k témuž by znamenaly dvě místa, kde se dá
/// udělat chyba v bezpečnosti — tentýž argument, jakým plán zdůvodňuje
/// společný tok přihlášení pro web i appku.
/// </para>
/// </summary>
public class KlicLodi : IHlasiVerzi
{
    public int Id { get; set; }

    public int LodId { get; set; }
    public Lod? Lod { get; set; }

    /// <summary>
    /// <b>Klíč na regatu</b> (konzilium posádky na regatu, ZÁVĚR bod 2):
    /// regata, na kterou kapitán lodi B dal QR člověku, který jinak jezdí
    /// jinde. <c>null</c> je stálý klíč. Telefon ho drží ve druhém slotu
    /// a v jeho době má přednost před stálým; trvalá vazba k lodi B
    /// nevzniká.
    /// </summary>
    public int? ZavodId { get; set; }
    public Zavody.Zavod? Zavod { get; set; }

    // Smazaná regata nechá ZavodId prázdné (SetNull), PlatiDo ale zůstane:
    // klíč na regatu se proto pozná podle PlatiDo, ne podle ZavodId.

    /// <summary>
    /// <b>Čí je telefon</b> (ergonomie posádek, bod 1; krok 4): účet, který byl
    /// v appce přihlášený, když telefon pozvánku uplatnil. Nikdy podle jména.
    /// Prázdné u telefonu bez účtu a u klíčů z doby před 10. 12. 2026.
    /// Podle toho se pozná kapitánův telefon (posádka na regatu, rozhodnutí
    /// Filipa z 9. 12. večer).
    /// </summary>
    public Guid? DrzitelUcetId { get; set; }

    /// <summary>Od kdy klíč na regatu platí: pražská půlnoc prvního dne regaty.</summary>
    public DateTimeOffset? PlatiOd { get; set; }

    /// <summary>
    /// Do kdy klíč na regatu platí. Pak zaniká sám a telefon se vrátí ke
    /// stálému klíči (<see cref="KliceSprava.KonecKliceNaRegatu"/>).
    /// </summary>
    public DateTimeOffset? PlatiDo { get; set; }

    /// <summary>
    /// Otisk tajemství, ne tajemství samo.
    /// <para>
    /// <b>Hodnota klíče se ukládá jen jako otisk</b>, stejně jako heslo.
    /// Kdyby se databáze dostala ven, s otiskem nikdo polohy neposílá. Klíč
    /// v čitelné podobě existuje jen jednou — v okamžiku vydání, kdy odchází
    /// do telefonu.
    /// </para>
    /// </summary>
    public required string Otisk { get; set; }

    /// <summary>
    /// Jméno, jak ho zadal kapitán — <b>nanejvýš tohle</b> o členu posádky
    /// víme. *„Posádka jen QR, maximálně jméno, aby se vědělo"* (Filip).
    /// </summary>
    public string? Jmeno { get; set; }

    /// <summary>Kdo klíč vydal. Za identitu toho člověka ručí on.</summary>
    public Guid VydalUcetId { get; set; }
    public Uzivatel? Vydal { get; set; }

    /// <summary>
    /// <b>Klíč kormidelníka</b> (konzilium půjčovní lodi, ZAVER bod 2): klíč
    /// na regatu, který k půjčovní lodi vydal pořadatel nebo rozhodčí od
    /// stolu prezence. Jeho držitel smí — i bez účtu — vydat posádce další
    /// QR na regatu téže lodi (<see cref="KlicKormidelnika"/>). Klíč vydaný
    /// tímhle klíčem příznak nemá: první koleno, dál se nevydává.
    /// </summary>
    public bool Kormidelnik { get; set; }

    /// <summary>
    /// Klíč kormidelníka, který tenhle klíč vydal; <c>null</c> u klíče od
    /// stolu nebo od kapitána. <see cref="VydalUcetId"/> pak nese účet, který
    /// vydal klíč kormidelníka — za každým klíčem tak dál stojí účet.
    /// </summary>
    public int? VydalKlicId { get; set; }

    public DateTimeOffset VydanV { get; set; }

    /// <summary>Kdy se klíč naposledy ozval. Podle toho se pozná nepoužitý.</summary>
    public DateTimeOffset? PosledniPouzitiV { get; set; }

    /// <summary>
    /// Kolik procent baterie měl telefon, když se naposledy ozval.
    /// <para>
    /// <b>„Vidíme všechny, ale jsou vybití"</b> (Filip, 26. 10. 2026) je
    /// jiná zpráva než „nevidíme je", a na tabuli i pořadateli se hodí
    /// dřív, než se to stane. Spotřeba je změřená — 1,96 % za hodinu se
    /// zhasnutým displejem —, takže z posledního hlášení jde odhadnout,
    /// jak dlouho telefon vydrží.
    /// </para>
    /// <para>
    /// <c>null</c> znamená „neříká", ne „plná": starší appka pole
    /// neposílá a nedosazuje se pravděpodobná hodnota.
    /// </para>
    /// </summary>
    public int? BaterieProcent { get; set; }

    /// <summary>
    /// <b>Dočasné odepnutí z trackingu</b> (Filip, 21. 10. 2026): člen
    /// posádky zůstává, jen tuhle regatu nejede nebo odjel po prvním dni
    /// domů. Telefon přestane posílat, ale příští závod se nemusí párovat
    /// znovu — a řeší to past *„telefon, který zůstal v autě"*.
    /// <para>
    /// <b>Smí to kapitán i sám držitel klíče.</b> Kapitán z výpisu klíčů
    /// (<c>KliceSprava.SledujAsync</c>), držitel z telefonu
    /// (<c>SledujSamAsync</c>) — plán to žádá větou, ne poznámkou pod čarou:
    /// *„kdo odjíždí, vypne si to sám a není odkázaný na to, že na něj někdo
    /// nezapomene."* Proto je odepnutí obousměrné i pro odepnutý klíč: jinak
    /// by se telefon nepřipnul zpátky a bylo by to k ničemu právě tehdy, kdy
    /// to má pomoct.
    /// </para>
    /// </summary>
    public bool Sleduje { get; set; } = true;

    /// <summary>
    /// <b>Trvalé odebrání z posádky.</b> Klíč zaniká a nedá se oživit.
    /// <b>Smí to majitel a kapitán</b> — odebrat klíč je zásah do cizího
    /// telefonu a za posádku odpovídá kapitán.
    /// <para>
    /// Sám držitel se odebrat nemůže; co si zvládne sám, je odepnutí
    /// (<see cref="Sleduje"/>). Do 25. 10. 2026 tu stálo, že odebrat smí
    /// i pořadatel a sám držitel — neplatilo ani jedno a plán pořadatele
    /// v tabulce nemá. <b>Otevřené zůstává, jestli tam patřit má</b>:
    /// pořadatel je dnes jediný, kdo past *„telefon, který zůstal v autě"*
    /// vidí z vody a nemá s ní co dělat.
    /// </para>
    /// </summary>
    public DateTimeOffset? OdebranV { get; set; }

    /// <summary>Klíč, kterým se smí posílat: existuje, není odebraný a sleduje.</summary>
    public bool Platny => OdebranV is null && Sleduje;

    /// <summary>
    /// Platí klíč v daném okamžiku? U stálého je to <see cref="Platny"/>;
    /// klíč na regatu po <see cref="PlatiDo"/> zanikl.
    /// </summary>
    public bool PlatnyV(DateTimeOffset kdy) => Platny && (PlatiDo is null || kdy < PlatiDo);

    // --- Na čem telefon jede (X-Appka-Verze) -------------------------------
    // Popis polí je u rozhraní. Předpona „Verze" je schválně: `Otisk`
    // výš je otisk tajemství, ne otisk appky.

    /// <inheritdoc/>
    public string? VerzePlatforma { get; set; }

    /// <inheritdoc/>
    public string? VerzeOtisk { get; set; }

    /// <inheritdoc/>
    public Guid? VerzeAktualizace { get; set; }

    /// <inheritdoc/>
    public string? VerzeKanal { get; set; }

    /// <inheritdoc/>
    public SpusteniAppky? VerzeSpusteni { get; set; }

    /// <inheritdoc/>
    public Guid? VerzeCeka { get; set; }

    /// <inheritdoc/>
    public DateTimeOffset? VerzeOdV { get; set; }

    /// <inheritdoc/>
    public DateTimeOffset? VerzeHlasenaV { get; set; }
}

/// <summary>
/// Pozvánka, kterou nese QR.
/// <para>
/// <b>QR nenese samotný klíč.</b> Kód se dá vyfotit přes rameno nebo zůstat
/// na papíře na stole; proto nese jen jednorázovou pozvánku, kterou appka
/// vymění za klíč, a tím se spotřebuje. Kdo ji uplatní druhý, nedostane nic.
/// </para>
/// </summary>
public class PozvankaKlice
{
    public int Id { get; set; }

    public int LodId { get; set; }
    public Lod? Lod { get; set; }

    /// <summary>Otisk kódu z QR. Čitelný kód existuje jen v tom QR.</summary>
    public required string Otisk { get; set; }

    /// <summary>
    /// Otisk <b>krátkého kódu</b> k opsání, který stojí pod QR (Filip,
    /// 9. 12. 2026: „QR i krátký kód, obojí"). Šest znaků v abecedě kódu do
    /// posádky (<c>Lode.Kody</c>), aby se člověk naučil jeden tvar.
    /// <para>
    /// Platí stejně dlouho jako pozvánka a spotřebuje se s ní. Je to slabé
    /// tajemství (32⁶ ≈ 10⁹), proto ho chrání limit pokusů
    /// (<see cref="LimitKratkehoKodu"/>), ne délka. Otisk SHA-256 drží
    /// čitelný kód mimo databázi, ale proti zkoušení offline u šesti znaků
    /// nestačí — chrání hlavně jednorázovost a 48 hodin platnosti.
    /// </para>
    /// <para>
    /// <b>Unikátní napříč všemi pozvánkami, i spotřebovanými.</b> Platnost je
    /// čas a ten do podmínky indexu nepatří; s jednotkami tisíc pozvánek
    /// za rok je kolize vzácná a vystavení ji zopakuje. <c>null</c> mají
    /// pozvánky z doby před krátkým kódem.
    /// </para>
    /// </summary>
    public string? OtiskKratky { get; set; }

    /// <summary>Jméno člena posádky, jak ho zadal kapitán.</summary>
    public string? Jmeno { get; set; }

    /// <summary>
    /// Regata, na kterou pozvánka dá <b>klíč na regatu</b>. <c>null</c>
    /// znamená stálý klíč.
    /// </summary>
    public int? ZavodId { get; set; }
    public Zavody.Zavod? Zavod { get; set; }

    public Guid VydalUcetId { get; set; }
    public DateTimeOffset VydanaV { get; set; }

    /// <summary>Uplatní se jako klíč kormidelníka (<see cref="KlicLodi.Kormidelnik"/>).</summary>
    public bool Kormidelnik { get; set; }

    /// <summary>Klíč kormidelníka, který pozvánku vystavil (<see cref="KlicLodi.VydalKlicId"/>).</summary>
    public int? VydalKlicId { get; set; }

    /// <summary>
    /// Dokdy se dá uplatnit. Pozvánka je na rozpravu, ne na celou sezónu —
    /// nevyužitá nesmí ležet jako trvalý vstup do lodi.
    /// </summary>
    public DateTimeOffset PlatiDo { get; set; }

    /// <summary>Kdy ji někdo vyměnil za klíč. Podruhé už to nejde.</summary>
    public DateTimeOffset? UplatnenaV { get; set; }

    public bool Uplatnitelna(DateTimeOffset ted) => UplatnenaV is null && PlatiDo > ted;
}
