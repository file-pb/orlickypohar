namespace OrlickyPohar.Api.Features.Vstup;

/// <summary>
/// Jeden pokus o vstup — založení účtu z webu, nebo krátký kód pozvánky ke
/// klíči. Drží se jen pro limity (<see cref="LimitVstupu"/>,
/// <c>Klice.LimitKratkehoKodu</c>) a po dvou dnech se maže (<see cref="UklidVstupu"/>).
/// <para>
/// <b>E-mail se neukládá</b>, jen otisk SHA-256 malými písmeny: limit potřebuje
/// poznat stejnou adresu, ne ji přečíst. IP se ukládá, jak přišla — po dvou
/// dnech zmizí a bez ní by se skript nedal zastavit.
/// </para>
/// </summary>
public class PokusOVstup
{
    public long Id { get; set; }

    public DruhPokusu Druh { get; set; }

    /// <summary>IP adresa, nebo otisk e-mailu; u <see cref="DruhPokusu.Ucet"/> prázdné.</summary>
    public required string Klic { get; set; }

    public DateTimeOffset Cas { get; set; }

    public const int KlicNejvic = 64;
}

public enum DruhPokusu
{
    /// <summary>Pokus z jedné IP adresy (i nepovedený).</summary>
    Ip,

    /// <summary>Odeslaný mail na adresu — zapisuje se až po založení účtu.</summary>
    Email,

    /// <summary>Založený účet kdekoliv. Globální strop, ať zbude pošta i na obnovu hesla.</summary>
    Ucet,

    /// <summary>
    /// Pokus o krátký kód pozvánky ke klíči nebo o náhled pozvánky, klíčem
    /// je IP (<c>Klice.LimitKratkehoKodu</c>). Sdílí tabulku i dvoudenní úklid.
    /// </summary>
    KodKlice,

    /// <summary>
    /// Pokus o krátký kód, který limit odmítl. Počítá se do stropu adresy,
    /// ne do celkového — jinak by celkový strop vyčerpala jediná adresa.
    /// Jméno nejvýš na deset znaků, sloupec má <c>HasMaxLength(10)</c>.
    /// </summary>
    KodStop,

    /// <summary>Registrace zařízení k upozorněním, klíčem je IP (<c>Upozorneni.LimitZarizeni</c>).</summary>
    Zarizeni,
}
