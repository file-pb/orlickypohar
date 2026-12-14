using OrlickyPohar.Api.Features.Appka;

namespace OrlickyPohar.Api.Features.Upozorneni;

/// <summary>Platforma zařízení. Rozhoduje jen o transportu uvnitř Expa.</summary>
public enum PlatformaZarizeni
{
    Android = 0,
    Ios = 1,
}

/// <summary>
/// Telefon, který chce dostávat upozornění.
///
/// <para>
/// <b>Bez účtu</b> (plán, <i>Dvě úrovně upozornění</i>): veřejná
/// upozornění — výsledky, nový článek, termín závodu — nesmějí vyžadovat
/// přihlášení. Divák ani fanoušek nemá kvůli termínu závodu nic zakládat.
/// Účastnická upozornění přijdou později a ta účet potřebují, protože se
/// musí vědět, které zařízení patří které lodi.
/// </para>
/// <para>
/// <b>Token je identita zařízení a mění se.</b> Expo ho vydává znovu po
/// přeinstalaci i po obnově ze zálohy, takže se registrace posílá při jeho
/// změně a token je unikátní klíč: tentýž telefon se nesmí zapsat dvakrát
/// a dostat všechno dvakrát.
/// </para>
/// </summary>
public class Zarizeni : IHlasiVerzi
{
    public int Id { get; set; }

    /// <summary>Expo push token (<c>ExponentPushToken[…]</c>). Unikátní.</summary>
    public required string Token { get; set; }

    public PlatformaZarizeni Platforma { get; set; }

    /// <summary>
    /// Co odebírá, oddělené čárkou — <c>serie:2027,zavod:jarni-vitr</c>.
    ///
    /// <para>
    /// <b>Sloupec, ne tabulka.</b> Odběrů má zařízení jednotky a mění se
    /// celé najednou (appka pošle seznam, jaký má); vlastní tabulka by
    /// přinesla joiny a mazání bez jediné otázky, na kterou by uměla
    /// odpovědět líp.
    /// </para>
    /// </summary>
    public required string Odbery { get; set; }

    /// <summary>
    /// Čí je to telefon — účet, jehož klíčem (nebo tokenem) se při
    /// registraci prokázal. <c>null</c> u telefonu bez účtu.
    ///
    /// <para>
    /// <b>Jediná cesta ke zprávě „pro tebe".</b> Odběry jsou veřejné
    /// a neověřené, takže po nich nesmí jít nic, co patří jen jedné lodi —
    /// třeba důvod odmítnuté přihlášky. Vazba se proto nastavuje jen
    /// z ověřené identity a <b>každá registrace bez ní ji maže</b>: telefon,
    /// který klíč zapomněl, už zprávy účtu dostávat nemá
    /// (9. 12. 2026, zpráva kapitánovi o přihlášce).
    /// </para>
    /// </summary>
    public Guid? UzivatelId { get; set; }

    /// <summary>
    /// <b>Klíč lodi, který telefon drží</b> (ZA5, konzilium rozhodci-2 P3;
    /// 14. 12. 2026): posádka bez účtu se k lodi připojí jen QR, a kanál
    /// regaty ji podle účtu nenajde. Výstraha OCS, pokyn komise a zkrácení
    /// dráhy jí přitom patří stejně jako kapitánovi.
    /// <para>
    /// Platí totéž co pro <see cref="UzivatelId"/>: nastaví se jen z klíče,
    /// který telefon v registraci prokázal (hlavička <c>X-Klic-Lodi</c>),
    /// a <b>registrace bez něj vazbu maže</b>. Jestli klíč ještě platí
    /// (odebraný, odepnutý, propadlý), se rozhoduje až při odeslání.
    /// </para>
    /// </summary>
    public int? KlicLodiId { get; set; }

    /// <summary>
    /// Klíč na regatu ze druhého slotu telefonu (hlavička
    /// <c>X-Klic-Lodi-Regata</c>). Telefon ho drží vedle stálého a v době
    /// regaty jede za něj; zprávy té regaty mu proto patří taky.
    /// </summary>
    public int? KlicNaRegatuId { get; set; }

    public DateTimeOffset ZapsanoV { get; set; }

    /// <summary>Naposledy se ozvalo. Podle toho se uklízejí mrtvá zařízení.</summary>
    public DateTimeOffset NaposledyV { get; set; }

    // --- Na čem telefon jede (X-Appka-Verze) -------------------------------
    // Popis polí je u rozhraní. Zapisuje se při registraci: při změně tokenu
    // či odběrů a jednou po každé nové verzi appky (obnovRegistraci).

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
/// Tvar odběrů a meze fronty. Čisté funkce — ptá se na ně zápis i odesílání,
/// takže se musí dát zkoušet bez databáze.
/// </summary>
public static class Odbery
{
    /// <summary>Po kolika marných pokusech se úkol vzdá.</summary>
    public const int NejvicPokusu = 5;

    /// <summary>Kolik úkolů vezme jedno probuzení úlohy.</summary>
    public const int DavkaOdeslani = 50;

    /// <summary>Kolik odběrů smí mít jedno zařízení.</summary>
    public const int NejvicOdberu = 50;

    public static string Serie(string slug) => $"serie:{slug}";

    /// <summary>
    /// Zprávy jedné regatě: <c>zavod:{ročník}/{regata}</c>. Slug regaty
    /// sám jednoznačný není — Jarní vítr je v každém ročníku.
    /// <para>
    /// <b>Komu to dojde, rozhoduje server</b> (konzilium rozhodci-2, P3;
    /// 12. 12. 2026): telefonům účtů, které mají loď přihlášenou na regatu,
    /// a členům její posádky s účtem — viz <c>UpozorneniSprava.TokenyAsync</c>.
    /// Appka se k regatě hlásit nemusí, takže zprávu dostanou i telefony
    /// s appkou, která o kanálu regaty neví. Kdo si ho zapíše výslovně,
    /// dostane ji taky.
    /// </para>
    /// </summary>
    public static string Zavod(string serie, string slug) => $"{PredponaZavodu}{serie}/{slug}";

    public const string PredponaZavodu = "zavod:";

    /// <summary>Rozloží odběr regaty na ročník a regatu; jiný tvar vrátí <c>null</c>.</summary>
    public static (string Serie, string Zavod)? ZeZavodu(string odber)
    {
        if (!odber.StartsWith(PredponaZavodu, StringComparison.Ordinal)) return null;
        var casti = odber[PredponaZavodu.Length..].Split('/');
        return casti.Length == 2 && casti[0].Length > 0 && casti[1].Length > 0 ? (casti[0], casti[1]) : null;
    }

    /// <summary>
    /// Zprávy jednomu účtu. <b>Nedá se odebírat</b> — <see cref="ProcNejdeZapsat"/>
    /// ho z registrace nepustí; zařízení k němu patří přes
    /// <see cref="Zarizeni.UzivatelId"/>, ne přes sloupec odběrů.
    /// </summary>
    public static string Ucet(Guid uzivatelId) => $"{PredponaUctu}{uzivatelId:D}";

    public const string PredponaUctu = "ucet:";

    /// <summary>
    /// <b>Zprávy jedné lodi na regatě</b> (ZA6-2): telefony téže skupiny jako
    /// kanál regaty, jen pro jednu přihlášku. Stejně jako účet se nedá
    /// odebírat — <see cref="ProcNejdeZapsat"/> ho z registrace nepustí.
    /// </summary>
    public static string Lod(string serie, string zavod, int prihlaskaId) =>
        $"{PredponaLodi}{serie}/{zavod}/{prihlaskaId}";

    public const string PredponaLodi = "lod:";

    /// <summary>Rozloží odběr lodi; jiný tvar vrátí <c>null</c>.</summary>
    public static (string Serie, string Zavod, int Prihlaska)? ZLodi(string odber)
    {
        if (!odber.StartsWith(PredponaLodi, StringComparison.Ordinal)) return null;
        var casti = odber[PredponaLodi.Length..].Split('/');
        return casti.Length == 3 && casti[0].Length > 0 && casti[1].Length > 0
               && int.TryParse(casti[2], out var prihlaska)
            ? (casti[0], casti[1], prihlaska)
            : null;
    }

    /// <summary>
    /// Odběry do sloupce. <b>Řadí a odstraňuje duplicity</b>, aby se tentýž
    /// seznam vždycky uložil stejně a šel porovnat textem.
    /// </summary>
    public static string DoSloupce(IEnumerable<string> odbery) =>
        string.Join(",", odbery
            .Select(o => o.Trim())
            .Where(o => o.Length > 0)
            .Distinct(StringComparer.Ordinal)
            .Order(StringComparer.Ordinal));

    public static IReadOnlyList<string> ZeSloupce(string? sloupec) =>
        string.IsNullOrWhiteSpace(sloupec)
            ? []
            : sloupec.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    /// <summary>
    /// Proč registrace nejde — nebo <c>null</c>.
    ///
    /// <para>
    /// <b>Token se kontroluje na tvar, ne jen na prázdnotu.</b> Je to
    /// veřejný endpoint bez přihlášení, takže se do něj dá poslat cokoliv;
    /// bez kontroly by se tabulka plnila nesmysly, na které by pak odesílací
    /// úloha marně volala Expo.
    /// </para>
    /// </summary>
    public static string? ProcNejdeZapsat(string? token, IReadOnlyList<string> odbery)
    {
        if (string.IsNullOrWhiteSpace(token)) return "Chybí token zařízení.";
        if (!token.StartsWith("ExponentPushToken[", StringComparison.Ordinal)
            || !token.EndsWith("]", StringComparison.Ordinal))
            return "Token nemá tvar, jaký Expo vydává.";
        if (odbery.Count > NejvicOdberu)
            return $"Zařízení smí odebírat nejvýš {NejvicOdberu} věcí.";
        if (odbery.Any(o => !o.StartsWith("serie:", StringComparison.Ordinal)
                            && !o.StartsWith("zavod:", StringComparison.Ordinal)))
            return "Odběr musí být „serie:…“ nebo „zavod:…“.";
        return null;
    }

    /// <summary>
    /// Za jak dlouho zkusit znovu po tolikátém marném pokusu. Roste, aby
    /// se při výpadku Expa nevolalo v těsné smyčce.
    /// </summary>
    public static TimeSpan ZkusitZa(int pokusu) =>
        TimeSpan.FromMinutes(Math.Min(Math.Pow(4, Math.Max(pokusu, 1)), 60));
}
