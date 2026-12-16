using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co se s návrhem ukončení dělá.</summary>
public enum UkonNavrhuUkonceni
{
    /// <summary>Pomocník zvedl praporek.</summary>
    Navrhnout,

    /// <summary>Pomocník si to rozmyslel.</summary>
    VzitZpet,

    /// <summary>Kdo rozhoduje, ještě čeká: „Ještě ne".</summary>
    JesteNe,
}

public record NavrhUkonceniVstup(UkonNavrhuUkonceni Ukon);

/// <param name="Muj">Navrhl to ten, kdo se ptá.</param>
/// <param name="ZatimNe">Kdo na návrh odpověděl „Ještě ne"; <c>null</c>, dokud čeká.</param>
public record NavrhUkonceniDto(string Kdo, DateTimeOffset NavrzenoV, bool Muj, string? ZatimNe);

/// <summary>Konec rozjížďky očima toho, kdo stojí u cíle (CI5).</summary>
/// <param name="SmiUkoncit">Smí rozjížďku ukončit; jinak konec jen navrhuje.</param>
/// <param name="Rozhoduje">Kdo velí, a tedy o návrhu rozhoduje; <c>null</c>, když nikdo.</param>
/// <param name="RozhodujesTy">Návrh se ukazuje tobě: velíš, nebo nevelí nikdo a ukončit smíš.</param>
public record UkonceniDto(bool SmiUkoncit, string? Rozhoduje, bool RozhodujesTy, NavrhUkonceniDto? Navrh);

/// <summary>
/// <b>Pomocník konec rozjížďky navrhuje, nerozhoduje</b> (CI5, Filip
/// 15. 12. 2026: *„jako pomezní sudí ve fotbale"*). Čisté funkce; totéž
/// pravidlo má appka v <c>app/src/lib/cil.ts</c>.
/// </summary>
public static class NavrhUkonceni
{
    public const string JenNavrh =
        "Rozjížďku ukončuje ten, kdo velí. Jako pomocník můžeš ukončení navrhnout.";

    /// <summary>Pomocník jen tehdy, když převzal velení; ostatní u vody vždycky.</summary>
    public static bool SmiUkoncit(bool jenPomocnik, bool veli) => !jenPomocnik || veli;

    /// <summary>
    /// Platí uložený návrh? Návrh z doby před novým startem patří k jízdě,
    /// která se odvolala, a u zastavené časomíry už není co navrhovat.
    /// </summary>
    public static bool Plati(DateTimeOffset? navrzenoV, DateTimeOffset? startV, DateTimeOffset? konecV) =>
        navrzenoV is { } kdy && startV is { } start && kdy >= start && konecV is null;
}

public class NavrhUkonceniSprava(AppDbContext db, VeleniSprava veleni, TimeProvider cas)
{
    public async Task<bool> SmiUkoncitAsync(int zavodId, Guid? ja, bool jenPomocnik, CancellationToken ct) =>
        NavrhUkonceni.SmiUkoncit(
            jenPomocnik,
            jenPomocnik && ja is { } kdo && await veleni.KdoVeliProAsync(zavodId, kdo, ct) == kdo);

    public async Task<UkonceniDto> StavAsync(Rozjizdka r, Guid? ja, bool jenPomocnik, CancellationToken ct)
    {
        var velitel = await veleni.KdoVeliProAsync(r.ZavodId, ja, ct);
        var smi = NavrhUkonceni.SmiUkoncit(jenPomocnik, velitel is not null && velitel == ja);
        var plati = NavrhUkonceni.Plati(r.UkonceniNavrzenoV, r.StartV, r.KonecV);

        Guid?[] ids = [velitel, r.UkonceniNavrhlId, r.UkonceniZatimNeId];
        var jmena = await db.Uzivatele.AsNoTracking().Where(u => ids.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.Zobrazovane, ct);
        string? Jmeno(Guid? id) => id is { } i ? jmena.GetValueOrDefault(i) ?? "neznámý" : null;

        return new UkonceniDto(
            smi,
            Jmeno(velitel),
            smi && (velitel is null || velitel == ja),
            plati
                ? new NavrhUkonceniDto(
                    Jmeno(r.UkonceniNavrhlId) ?? "neznámý", r.UkonceniNavrzenoV!.Value,
                    ja is not null && r.UkonceniNavrhlId == ja, Jmeno(r.UkonceniZatimNeId))
                : null);
    }

    /// <summary>Provede úkon nad návrhem. Vrací text chyby, nebo <c>null</c>.</summary>
    public async Task<string?> ProvedAsync(
        Rozjizdka r, UkonNavrhuUkonceni ukon, Guid ja, bool jenPomocnik, CancellationToken ct)
    {
        var ceka = NavrhUkonceni.Plati(r.UkonceniNavrzenoV, r.StartV, r.KonecV) && r.UkonceniZatimNeId is null;

        switch (ukon)
        {
            case UkonNavrhuUkonceni.Navrhnout:
                if (r.KonecV is not null) return "Rozjížďka už je ukončená.";
                if (!Zapis.Odstartovala(r.StartV, cas.GetUtcNow()))
                    return "Rozjížďka není odstartovaná, takže není co ukončit.";
                // Praporek už drží někdo jiný: zůstává první, čas i jméno.
                if (ceka) return null;
                (r.UkonceniNavrhlId, r.UkonceniNavrzenoV, r.UkonceniZatimNeId) = (ja, cas.GetUtcNow(), null);
                break;

            case UkonNavrhuUkonceni.VzitZpet:
                if (r.UkonceniNavrhlId != ja) return null;
                Zahod(r);
                break;

            default:
                if (!await SmiUkoncitAsync(r.ZavodId, ja, jenPomocnik, ct)) return NavrhUkonceni.JenNavrh;
                if (!ceka) return null;
                r.UkonceniZatimNeId = ja;
                break;
        }

        await db.SaveChangesAsync(ct);
        return null;
    }

    public static void Zahod(Rozjizdka r) =>
        (r.UkonceniNavrhlId, r.UkonceniNavrzenoV, r.UkonceniZatimNeId) = (null, null, null);
}
