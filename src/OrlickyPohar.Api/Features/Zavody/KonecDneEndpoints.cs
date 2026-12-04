using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co rozhodčí pošle, když dává Jedeme do přístavu.</summary>
/// <param name="Duvod">Proč. Ven jde jen tenhle kód, ne volný text.</param>
/// <param name="RegataKonci">
/// Končí tím celá regata? Poslední vypsaný den to platí samo. Jindy —
/// vícedenní regata, u které se zítra nepojede — to rozhodčí řekne výslovně.
/// </param>
/// <param name="Okolnosti">
/// Kdy a odkud rozhodčí rozhodl. <b>Čas z telefonu je čas konce dne</b>:
/// appka úkon drží ve frontě, dokud nechytí signál, a konec dne platí od
/// chvíle rozhodnutí, ne doručení.
/// </param>
public record KonecDneVstup(
    DuvodKonceDne? Duvod = null,
    bool RegataKonci = false,
    Spolecne.OkolnostiVstup? Okolnosti = null);

/// <summary>
/// Konec závodního dne tak, jak ho vidí posádka, divák i tabule.
/// <b>Platnost počítá server</b>: v detailu regaty je jen tehdy, když
/// platí, a <see cref="PlatiDo"/> dovolí klientovi bez signálu poznat, že
/// vypršel.
/// </summary>
/// <param name="V">Kdy rozhodčí den ukončil.</param>
/// <param name="Duvod">Proč, pokud to řekl.</param>
/// <param name="RegataKonci">Skončila celá regata, ne jen dnešek.</param>
/// <param name="PlatiDo">
/// Pražská půlnoc po konci „pro dnešek“; u konce regaty <c>null</c>. Dřív
/// konec přebije nový den — rozprava, kterou se otevře další okno.
/// </param>
/// <param name="VratitDo">Do kdy ho rozhodčí může vzít zpět.</param>
public record KonecDneVerejnyDto(
    DateTimeOffset V,
    DuvodKonceDne? Duvod,
    bool RegataKonci,
    DateTimeOffset? PlatiDo,
    DateTimeOffset VratitDo);

/// <summary>Odpověď rozhodčímu: co konec dne udělal a co zbývá.</summary>
/// <param name="Odlozene">Čísla rozjížděk, které se odložily na další den.</param>
/// <param name="Vyrazene">Čísla rozjížděk, které vyřadil konec regaty („nejela“).</param>
/// <param name="Zbylo">Rozjížďky, na které konec dne nesáhl, protože je nikdo nedořešil.</param>
/// <param name="OknoDo">Kdy doběhne záznam tras, běželo-li okno dne.</param>
/// <param name="Stav">Stav regaty po konci dne.</param>
/// <param name="Veta">Totéž jednou větou, pro člověka.</param>
public record KonecDneDto(
    KonecDneVerejnyDto Konec,
    IReadOnlyList<int> Odlozene,
    IReadOnlyList<int> Vyrazene,
    IReadOnlyList<int> Zbylo,
    DateTimeOffset? OknoDo,
    StavZavodu Stav,
    string Veta,
    // Rozjížďky, které konec dne od rozhodčího zamkl (ZAVER, bod 2).
    // Aditivně, na konci; pořadatelův konec dne nezamyká, tam je prázdné.
    IReadOnlyList<int>? Zamcene = null);

/// <summary>Odpověď na vrácení konce dne. <c>Vraceno: false</c> znamená, že nebylo co vracet.</summary>
public record KonecDneVraceniDto(bool Vraceno, string Veta);

/// <summary>
/// <b>Jedeme do přístavu</b> a jeho vrácení. Pravidla v <see cref="KonecDne"/>,
/// zápis v <see cref="KonecDneSprava"/>.
/// <para>
/// <b>Vrácení je samostatný úkon, ne vedlejší účinek ohlášení</b>
/// (oponentura, 28. 11. 2026). Ohlášením zakládá rozjížďku i web, když
/// večer přepisuje papír — a kdyby ohlášení konec dne rušilo, přepis v
/// hospodě by znovu pustil záznam poloh a posádkám vrátil „Čeká se“.
/// </para>
/// </summary>
public static class KonecDneEndpoints
{
    public static void MapKonecDne(this IEndpointRouteBuilder app)
    {
        var g = app.MapSpravu("/sprava/serie/{serie}/vysledky");

        g.MapPost("/{zavod}/konec-dne", UkonciAsync)
            .Produces<KonecDneDto>()
            .WithSummary("Jedeme do přístavu: ukončí závodní den")
            .WithDescription(
                "Pořadatel regaty, nebo rozhodčí ročníku. Pravidlově AP nad A: rozjížďky, které "
                + "neodstartovaly, se odloží na další závodní den; když končí regata (poslední "
                + "vypsaný den, nebo `regataKonci`), vyřadí se jako nejeté. Rozjížďku, která jede "
                + "nebo startuje, konec dne nepřejede — odmítne se větou. Záznam tras doběhne "
                + "do " + (int)KonecDne.RezervaNaNavrat.TotalMinutes + " minut. Regata se uzavře "
                + "jako odjetá se svými prvními zveřejněnými výsledky. Opakované volání nic nepřidá.");

        g.MapDelete("/{zavod}/konec-dne", VratAsync)
            .Produces<KonecDneVraceniDto>()
            .WithSummary("Vrátí konec závodního dne")
            .WithDescription(
                "Pořadatel regaty, nebo rozhodčí ročníku, do "
                + (int)KonecDne.LhutaVraceni.TotalMinutes + " minut od konce dne — oprava "
                + "omylu. Vyřazené rozjížďky se vrátí do programu a okno dne zpátky na původní "
                + "konec. Potom se pokračuje jen novou rozpravou.");
    }

    private static async Task<IResult> UkonciAsync(
        string serie, string zavod, [FromBody] KonecDneVstup? vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, KonecDneSprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await SmiAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Forbid();

        // <b>Zamyká jen rozhodčí</b> (ZAVER, bod 2). Kdo je pořadatel
        // i rozhodčí zároveň, jedná jako rozhodčí — zámek je jeho úkon.
        // Appka posílá totéž co dřív; víc udělá server.
        var rozhodci = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);

        var (konec, chyba) = await sprava.UkonciAsync(
            rozsah.ZavodId.Value, uzivatel, vstup ?? new KonecDneVstup(), ct, rozhodci);

        // <b>Odmítnutí je 400, ne 409.</b> Fronta v appce (`outbox.ts`) bere
        // čtyřistovku jako větu pravidla, kterou opakování nespraví;
        // cokoliv jiného by zkoušela znovu a znovu.
        return chyba is not null ? Results.BadRequest(new { error = chyba }) : Results.Ok(konec);
    }

    private static async Task<IResult> VratAsync(
        string serie, string zavod, ClaimsPrincipal kdo,
        Rozsahy rozsahy, KonecDneSprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();
        if (!await SmiAsync(kdo, rozsahy, rozsah, ct)) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } uzivatel) return Results.Forbid();

        var (vraceni, chyba) = await sprava.VratAsync(rozsah.ZavodId.Value, uzivatel, ct);
        return chyba is not null ? Results.BadRequest(new { error = chyba }) : Results.Ok(vraceni);
    }

    private static async Task<bool> SmiAsync(
        ClaimsPrincipal kdo, Rozsahy rozsahy, Rozsahy.Rozsah rozsah, CancellationToken ct)
    {
        var poradatel = await rozsahy.SmiAsync(
            kdo, new Pozadavek(Role.Organizator, rozsah.SerieId, rozsah.ZavodId), ct);
        return KonecDne.Smi(
            poradatel,
            !poradatel && await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct));
    }
}
