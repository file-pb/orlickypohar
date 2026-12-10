using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Identita;

/// <summary>
/// Uživatel aplikace. Jeho <c>Id</c> je <b>vlastní interní identifikátor</b>,
/// nikdy <c>sub</c> z tokenu.
/// <para>
/// Důvod je pravidlo platformy č. 5: OIDC standardizuje přihlášení, ne migraci
/// identity. Garantovaně unikátní je až dvojice <c>(iss, sub)</c> a při výměně
/// poskytovatele se mění obojí. Kdyby byl <c>sub</c> primárním klíčem, byla by
/// výměna poskytovatele datová migrace přes celou databázi místo vložení
/// řádků do jedné tabulky.
/// </para>
/// </summary>
public class Uzivatel
{
    public Guid Id { get; set; }

    /// <summary>
    /// Jméno k zobrazení, jak přišlo z tokenu. Drží se tu <b>jen pro výpis</b>
    /// — autoritativní je u poskytovatele a může se kdykoliv změnit. Nic se
    /// podle něj nepáruje.
    /// </summary>
    public required string Zobrazovane { get; set; }

    public string? Email { get; set; }

    /// <summary>
    /// Potvrdil si uživatel e-mail u poskytovatele (<c>email_verified</c>)?
    /// Srovnává se při každém přihlášení; <c>null</c> znamená, že to zatím
    /// nevíme (účet před 5. 12. 2026, nebo poskytovatel neřekl). Slouží
    /// rozhodčímu ve správě přihlášek — loď z registrace s nepotvrzeným
    /// e-mailem může patřit komukoliv.
    /// </summary>
    public bool? EmailOvereno { get; set; }

    public DateTimeOffset ZalozenV { get; set; }

    public DateTimeOffset? NaposledyPrihlasenV { get; set; }

    /// <summary>
    /// Kdy si účet člověk sám smazal. Vyplněné znamená <b>náhrobek</b>:
    /// jméno a e-mail jsou pryč, vazby na přihlášení taky, a řádek zůstal
    /// jen proto, aby cizí klíče ze závodní historie vedly někam.
    /// <para>
    /// <b>Není to příznak „smazáno", podle kterého by se filtrovalo čtení.</b>
    /// Kdyby byl, musela by ho hlídat každá cesta a jedna by to zapomněla.
    /// Náhrobek je prázdný, takže se o něj nikdo nemusí starat — a tenhle
    /// sloupec je tu kvůli jediné otázce: smazat podruhé už nejde.
    /// </para>
    /// </summary>
    public DateTimeOffset? SmazanV { get; set; }
}

/// <summary>
/// Vazba <c>(issuer, subject) → UserId</c>. Tahle jedna tabulka je rozdíl mezi
/// výměnou poskytovatele identity a datovou migrací.
/// <para>
/// Řádků může být na uživatele víc: po přechodu na jiného poskytovatele se
/// přidá nová vazba k témuž <c>UzivatelId</c> a stará se nechá být. Historie
/// oprávnění, osob i všeho ostatního tím zůstane nedotčená.
/// </para>
/// </summary>
public class UcetVazba
{
    public int Id { get; set; }

    /// <summary>Vydavatel tokenu, tedy adresa poskytovatele identity.</summary>
    public required string Issuer { get; set; }

    /// <summary><c>sub</c> z tokenu. Unikátní je až spolu s vydavatelem.</summary>
    public required string Subject { get; set; }

    public Guid UzivatelId { get; set; }
    public Uzivatel? Uzivatel { get; set; }

    public DateTimeOffset ZalozenV { get; set; }
}

/// <summary>
/// Co kdo smí. <c>Rozhodci</c> není stupeň mezi editorem a správcem, ale
/// <b>funkce v procesu</b> — proto samostatná role, ne úroveň.
/// <para>
/// <b>Čísla nejdou po řadě a nesmí se „srovnat".</b> Hodnoty se ukládají do
/// databáze, takže přečíslování by tiše přepsalo význam existujících řádků.
/// Nová role proto dostává další volné číslo, ne své místo v pořadí — a na
/// ničem to nezávisí, protože se role nikde neporovnávají velikostí, jen
/// vyjmenovaně v <see cref="Prava"/>.
/// </para>
/// </summary>
public enum Role
{
    /// <summary>Vidí publikované. Nemusí být přihlášený, proto se neuděluje.</summary>
    Ctenar = 0,

    /// <summary>Píše na blog svého rozsahu. Nic dalšího.</summary>
    Editor = 1,

    /// <summary>
    /// Pořadatel závodu. Vypisuje ho, spravuje přihlášené lodě, zakládá
    /// rozjížďky a zapisuje výsledky — a taky píše na blog, takže obsahuje
    /// editora.
    /// <para>
    /// Přibyla 9. 9. 2026 podle skutečného workflow: kalendář vede rozhodčí,
    /// ale samotný závod jeho pořadatel. Dřív to obojí spadalo pod editora,
    /// což slévalo dvě různé odpovědnosti do jedné role.
    /// </para>
    /// </summary>
    Organizator = 4,

    /// <summary>Ověřuje a schvaluje výsledky.</summary>
    Rozhodci = 2,

    /// <summary>Vše ve svém rozsahu, včetně publikace.</summary>
    Spravce = 3,
}

/// <summary>
/// Role v rozsahu. Rozsah je <b>celý web, celá série, nebo jedna
/// zastávka</b>: pořadatel Radavské regaty spravuje svůj závod, ne cizí.
/// <para>
/// <b>Celý web</b> (<c>SerieId</c> prázdné) přibyl 22. 9. 2026 kvůli
/// obecným článkům mimo ročník, které píše „editor webu". Pokrývá všechno
/// pod sebou — každý ročník i každou zastávku — stejně jako ročník pokrývá
/// své zastávky.
/// </para>
/// <para>
/// Tvar je schválně týž jako u <c>Clanek</c> — <c>SerieId</c> a
/// <c>ZavodId</c> volitelně. Právo psát na stránku zastávky se tak odvozuje
/// z téže dvojice, ze které se odvozuje sama stránka, a nemůžou se rozejít.
/// </para>
/// </summary>
public class Opravneni
{
    public int Id { get; set; }

    public Guid UzivatelId { get; set; }
    public Uzivatel? Uzivatel { get; set; }

    public Role Role { get; set; }

    /// <summary>Prázdné znamená celý web.</summary>
    public int? SerieId { get; set; }
    public Serie? Serie { get; set; }

    /// <summary>Prázdné znamená celý ročník, vyplněné jednu zastávku v něm.</summary>
    public int? ZavodId { get; set; }
    public Zavod? Zavod { get; set; }

    public DateTimeOffset UdelenoV { get; set; }
}
