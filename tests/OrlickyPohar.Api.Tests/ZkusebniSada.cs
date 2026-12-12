using System.Text.Json;
using OrlickyPohar.Api.Features.Oponentura;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Sada pro zkoušky mechaniky sad: první sada oponentury z 28. 10. 2026.
/// <para>
/// Zkoušky stojí na jejím tvaru — devět otázek, jedna s více volbami — a ne
/// na tom, na co se zrovna ptáme rozhodčího. Proto se po vyřízení přesunula
/// do <c>data/</c> a zasévaná sada (<see cref="ZasetaSada"/>) se může měnit,
/// aniž by se kvůli tomu přepisovaly zkoušky.
/// </para>
/// </summary>
public static class ZkusebniSada
{
    public const string Slug = "b-ceka-na-rozhodnuti";

    public static SadaVstup Obsah() =>
        JsonSerializer.Deserialize<SadaVstup>(
            File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Data", "oponentura-zkusebni-sada.json")),
            new JsonSerializerOptions(JsonSerializerDefaults.Web))
        ?? throw new InvalidOperationException("Zkušební sadu oponentury se nepodařilo přečíst.");
}
