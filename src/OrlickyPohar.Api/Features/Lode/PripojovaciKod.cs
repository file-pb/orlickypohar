using System.Security.Cryptography;
using OrlickyPohar.Api.Features.Identita;

namespace OrlickyPohar.Api.Features.Lode;

/// <summary>
/// Kód, kterým se člověk připojí k lodi — druhá cesta párování
/// (plán, *Jak se z přihlášení stane „kormidelník lodi Anička"*).
/// <para>
/// <b>Kód a QR jsou jedna věc ve dvou podobách</b> (Filip, 4. 10. 2026):
/// stejný řetězec se dá opsat z papíru i načíst z obrazovky. QR je
/// pohodlnější, opsání funguje i bez kamery a bez signálu v tu chvíli.
/// </para>
/// <para>
/// <b>Platí pár minut, ne celou sezónu.</b> Kód na displeji si kdokoliv
/// vyfotí přes rameno; krátká platnost to riziko skoro maže. Použít ho smí
/// víc lidí — posádka se připojuje po jednom z jednoho papíru.
/// </para>
/// </summary>
public class PripojovaciKod
{
    public int Id { get; set; }

    public int LodId { get; set; }
    public Lod? Lod { get; set; }

    /// <summary>Samotný kód. Velkými písmeny, bez snadno zaměnitelných znaků.</summary>
    public required string Kod { get; set; }

    /// <summary>Kdo ho vystavil: pořadatel, rozhodčí, nebo kapitán lodi.</summary>
    public Guid VystavilId { get; set; }
    public Uzivatel? Vystavil { get; set; }

    public DateTimeOffset VystavenV { get; set; }
    public DateTimeOffset PlatiDo { get; set; }

    /// <summary>Kolikrát se kód použil. Jen pro přehled, nic neblokuje.</summary>
    public int Pouzit { get; set; }

    /// <summary>
    /// Kolik <b>nových účtů</b> smí z kódu vzniknout (konzilium vstup
    /// návštěvníka, ZAVER bod 4). Zadává ho kapitán při vystavení, výchozí
    /// je jeden. Kód od pořadatele má nulu: papír u prezence účty nezakládá
    /// (bod 5). Kdo účet už má, se připojí bez ohledu na strop.
    /// </summary>
    public int StropUctu { get; set; }
}

/// <summary>
/// <b>Zamluvené místo v posádce</b> pro člověka, který teprve zakládá účet.
/// <para>
/// Kód platí čtvrt hodiny a vyplnit účet se do ní vejít nemusí. Proto se
/// kód ověří a zamluví <b>dřív</b>, než se ukážou pole, a zamluvení drží
/// hodinu. Každé čekající zamluvení bere jedno místo ze <see cref="PripojovaciKod.StropUctu"/>;
/// propadlé nevyužité místo se vrací a uplatnění účtem, který už existoval,
/// ho vrací taky (<c>KodySprava.Obsazeno</c>).
/// </para>
/// <para>
/// Do databáze jde jen otisk tokenu. Token sám leží v cookie prohlížeče
/// toho, kdo kód zadal.
/// </para>
/// </summary>
public class ZamluveniKodu
{
    public int Id { get; set; }

    public int KodId { get; set; }
    public PripojovaciKod? Kod { get; set; }

    /// <summary>SHA-256 tokenu, hexadecimálně.</summary>
    public required string Otisk { get; set; }

    public DateTimeOffset Vzniklo { get; set; }
    public DateTimeOffset PlatiDo { get; set; }

    /// <summary>Kdy a kým se zamluvení uplatnilo; do té doby prázdné.</summary>
    public DateTimeOffset? UplatnenoV { get; set; }
    public Guid? UzivatelId { get; set; }
}

/// <summary>Zamluvení pro web: token do cookie a loď do věty „Loď X na tebe počká".</summary>
public record ZamluveniDto(string Token, string Lod, DateTimeOffset PlatiDo);

/// <summary>Výsledek zamluvení. <c>Chyba</c>: <c>neplatny</c>, <c>vyprsel</c>, <c>vycerpan</c>, <c>bez-uctu</c>.</summary>
public record ZamluveniVysledek(ZamluveniDto? Zamluveni, string? Chyba);

/// <summary>
/// Vystavený kód pro klienta. <b>Jen řetězec a platnost</b> — adresu do QR
/// si poskládá web, který svou adresu zná; API ji vědět nepotřebuje a nemá
/// kvůli QR přibývat další proměnná prostředí.
/// </summary>
public record KodDto(string Kod, DateTimeOffset PlatiDo);

/// <summary>Co se stalo po zadání kódu.</summary>
/// <param name="LodId">Loď, ke které se účet připojil.</param>
/// <param name="Nazev">Jméno lodi, ať klient nemusí dohledávat.</param>
/// <param name="Role">Role, kterou účet dostal.</param>
/// <param name="JizBylo">Účet už k lodi patřil; nic se nezměnilo.</param>
public record PripojeniDto(int LodId, string Nazev, RoleKLodi Role, bool JizBylo);

/// <summary>Pravidla kódu. Čisté funkce, bez databáze.</summary>
public static class Kody
{
    /// <summary>
    /// Šest znaků z abecedy bez nul, jedniček, I a O: kód se opisuje
    /// z papíru u vody, kde se „0" a „O" plete každému. Zbývá 32 znaků,
    /// tedy přes miliardu možností — na krátkou platnost dost.
    /// </summary>
    public const string Abeceda = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

    public const int Delka = 6;

    /// <summary>
    /// Jak dlouho kód platí. Čtvrt hodiny stačí na registraci posádky
    /// u stolu a je krátká na to, aby fotka přes rameno byla k něčemu.
    /// </summary>
    public static readonly TimeSpan Platnost = TimeSpan.FromMinutes(15);

    public const string Neplatny = "Kód neplatí. Nech si vystavit nový.";

    /// <summary>Jak dlouho drží zamluvené místo v posádce. Na vyplnění účtu i ověření hesla dost.</summary>
    public static readonly TimeSpan PlatnostZamluveni = TimeSpan.FromHours(1);

    /// <summary>Výchozí a nejvyšší strop nových účtů z jednoho kapitánova kódu.</summary>
    public const int StropUctuVychozi = 1;
    public const int StropUctuNejvic = 10;

    public const string ZamluveniPropadlo =
        "Místo v posádce už nečeká — zamluvení platí hodinu. Požádej kapitána o nový kód, je to běžné.";

    /// <summary>Náhodný kód. Kryptografický generátor, ne `Random` — je to přístupový údaj.</summary>
    public static string Novy() =>
        RandomNumberGenerator.GetString(Abeceda, Delka);

    /// <summary>
    /// Srovná zadaný kód do podoby, ve které se hledá: velká písmena
    /// a pryč s mezerami i pomlčkami, které si lidé do opisu přidávají.
    /// </summary>
    public static string Uprav(string? kod) =>
        new([.. (kod ?? "").ToUpperInvariant().Where(Abeceda.Contains)]);

    /// <summary>
    /// Role, kterou nově připojený dostane. <b>Vždycky posádka.</b>
    /// <para>
    /// Do 5. 10. 2026 tu bylo „první je kapitán, další posádka". Pořadí
    /// u stolu ale o pravomocích rozhodovat nemá: kód je jeden papír pro
    /// celou posádku, takže kapitánem se stal ten, kdo byl první na
    /// telefonu. Napravit to nešlo — roli existující vazby neměnilo nic
    /// a posledního kapitána nejde odebrat, takže loď zůstala se špatným
    /// kapitánem a bez cesty zpátky (oponentura, 5. 10. 2026).
    /// </para>
    /// <para>
    /// Kapitána proto určuje správce ročníku: <see cref="Kapitanstvi"/>.
    /// Loď bez kapitána je normální stav, ne chyba — čeká na jeho určení.
    /// </para>
    /// </summary>
    public const RoleKLodi RoleProNoveho = RoleKLodi.Posadka;
}
