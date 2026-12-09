namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// Co se kapitán dozví, když pořadatel na kartě přihlášek rozhodne.
///
/// <para>
/// <b>Zprávu posílá samo tlačítko</b> (Filip, 9. 12. 2026). Zapsat, Vrátit
/// k doplnění i Odmítnout dřív jen přepnuly stav a kapitán to musel zjistit
/// sám. Druhý krok „a teď mu napiš" by pořadatel u vody vynechal — proto
/// žádný není: zpráva se zařadí do outboxu v téže transakci jako změna.
/// </para>
/// <para>
/// <b>Push i e-mail.</b> Push dojde jen na telefon napojený na účet
/// majitele, kapitána nebo toho, kdo požadavek poslal; e-mail na kontakt
/// z přihlášky dojde i tomu, kdo appku nemá — a ten, kdo se přihlásil
/// formulářem na webu, ji typicky nemá.
/// </para>
/// <para>
/// Čisté funkce — ptá se na ně zápis a musí se dát zkoušet bez databáze.
/// </para>
/// </summary>
public static class ZpravaKapitanovi
{
    /// <summary>Jde při tomhle přechodu kapitánovi zpráva?</summary>
    public static bool Posila(StavUcasti ze, StavUcasti na) => Druh(ze, na) is not null;

    /// <summary>
    /// Řádek upozornění, nebo <c>null</c>, když se nic neposílá. Důvod jde
    /// s vrácením i odmítnutím — bez něj by kapitán věděl, že je zle, ale
    /// ne co s tím.
    /// </summary>
    public static string? Text(StavUcasti ze, StavUcasti na, string lod, string? duvod)
    {
        var proc = string.IsNullOrWhiteSpace(duvod) ? null : duvod.Trim();
        return Druh(ze, na) switch
        {
            StavUcasti.Prihlasena => $"{lod} je zapsaná na regatu.",
            StavUcasti.KDoplneni => proc is null
                ? $"Přihlášku lodi {lod} je potřeba doplnit."
                : $"Přihlášku lodi {lod} je potřeba doplnit: {proc}",
            StavUcasti.Odmitnuta => proc is null
                ? $"Přihláška lodi {lod} nebyla přijata."
                : $"Přihláška lodi {lod} nebyla přijata: {proc}",
            _ => null,
        };
    }

    /// <summary>
    /// Adresa, na kterou se dá poslat, nebo <c>null</c>. Kontakt psal
    /// člověk do formuláře; co zjevně adresou není, se do fronty nedává,
    /// aby se na to pětkrát marně nevolalo SMTP.
    /// </summary>
    public static string? Adresa(string? email)
    {
        var a = email?.Trim();
        if (string.IsNullOrEmpty(a) || a.Length > 254 || a.Contains(' ')) return null;
        var zavinac = a.IndexOf('@');
        return zavinac > 0 && zavinac == a.LastIndexOf('@') && a.IndexOf('.', zavinac) > zavinac + 1
               && !a.EndsWith('.')
            ? a
            : null;
    }

    /// <summary>
    /// Které rozhodnutí to je: zapsání, vrácení, nebo odmítnutí. Zapsání
    /// jen z fronty (požadavek, vrácená, odmítnutá) — prezence zapsané lodi
    /// ani návrat odhlášené kapitánovi nic nového neříká.
    /// </summary>
    private static StavUcasti? Druh(StavUcasti ze, StavUcasti na)
    {
        if (ze == na) return null;
        return na switch
        {
            StavUcasti.Prihlasena or StavUcasti.Potvrzena
                when ze is StavUcasti.Pozadavek or StavUcasti.KDoplneni or StavUcasti.Odmitnuta
                => StavUcasti.Prihlasena,
            StavUcasti.KDoplneni => StavUcasti.KDoplneni,
            StavUcasti.Odmitnuta => StavUcasti.Odmitnuta,
            _ => null,
        };
    }
}
