using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Oponentura;

/// <summary>
/// Sada otázek, která po nasazení musí existovat, aby šel odkaz poslat hned.
/// <para>
/// <b>Obsah je soubor, ne kód</b> — <c>zaseta-sada.json</c> vedle téhle
/// třídy, ve tvaru, ve kterém sada přichází koncovým bodem
/// (<see cref="SadaVstup"/>). Je to tentýž soubor, který čte i mock
/// (<c>tools/fake-api.py</c>), takže texty otázek nejsou na dvou místech
/// a obrazovka se dá lokálně zkoušet s tím, co pak dostane rozhodčí.
/// </para>
/// <para>
/// <b>Proč je jedna sada v repozitáři, když sady jsou data.</b> Zakládají
/// se koncovým bodem (<c>POST …/oponentura</c>) a tak se přidá každá
/// další. Zaseje se při startu a <b>nic nepřepisuje</b>: sada, která už pod
/// tím slugem je, se nechá, jak je.
/// </para>
/// <para>
/// <b>Prosinec 2026: čtyři otázky místo devíti.</b> První sada
/// (<c>b-ceka-na-rozhodnuti</c>, 28. 10. 2026) byla celá zodpovězená
/// Milošovými nahrávkami týž večer a pozdějšími rozhodnutími; pět z jejích
/// vysvětlení navíc popisovalo aplikaci, jaká už není. Filip 12. 12. 2026:
/// nechat jen aktuální a věcné. Zbylo to, co ve frontě čeká na Miloše —
/// přípravná vlajka (R39, dvě otázky), jméno poháru a prezence. Obsah té
/// první sady žije dál jako zkušební data testů
/// (<c>data/oponentura-zkusebni-sada.json</c>).
/// </para>
/// </summary>
public static class ZasetaSada
{
    public const string Slug = "prosinec-2026";

    /// <summary>
    /// Sady, které se při startu odstraní, protože jejich otázky už neplatí.
    /// <para>
    /// <b>Jednorázový úklid v kódu, ne SQL přes SSH.</b> Mažou se i odpovědi
    /// (kaskádou); v <c>b-ceka-na-rozhodnuti</c> ležela jediná, Filipova
    /// zkušební. <b>Sada s nahrávkou se nemaže</b>: hlas je soubor v úložišti
    /// a kaskáda v databázi by ho tam nechala bez záznamu. Pak zůstane
    /// a v logu je varování.
    /// </para>
    /// </summary>
    public static readonly string[] Odebrane = ["b-ceka-na-rozhodnuti"];

    /// <summary>Jméno vloženého souboru s obsahem sady.</summary>
    private const string Zdroj = "OrlickyPohar.Api.Features.Oponentura.zaseta-sada.json";

    private static readonly JsonSerializerOptions Cteni =
        new(JsonSerializerDefaults.Web);

    /// <summary>
    /// Sada tak, jak by přišla koncovým bodem — tentýž tvar, tedy data.
    /// <para>
    /// Soubor je <b>vložený do assembly</b>, ne vedle binárky: kontejner se
    /// staví z <c>Dockerfile</c> a soubor, který by se zapomněl zkopírovat,
    /// by se projevil až tím, že se sada po nasazení nezasela — a to nikdo
    /// nehlídá. Vložený soubor se nemůže ztratit jinak než chybou buildu.
    /// </para>
    /// </summary>
    public static SadaVstup Obsah()
    {
        using var proud = typeof(ZasetaSada).Assembly.GetManifestResourceStream(Zdroj)
            ?? throw new InvalidOperationException(
                $"Ve assembly chybí vložený soubor {Zdroj}. Zkontroluj EmbeddedResource "
                + "v OrlickyPohar.Api.csproj.");

        return JsonSerializer.Deserialize<SadaVstup>(proud, Cteni)
            ?? throw new InvalidOperationException($"Soubor {Zdroj} se nepodařilo přečíst.");
    }

    /// <summary>
    /// Odstraní vyřízené sady a zaseje tuhle do nejnovějšího ročníku, pokud
    /// tam ještě není.
    /// <para>
    /// <b>Do nejnovějšího</b>, protože oponentura běží nad ročníkem, který
    /// se bude jezdit, a role rozhodčího je udělená v něm. Bez ročníku se
    /// nezasévá nic — sada bez rozsahu by neměla, koho se na právo zeptat.
    /// </para>
    /// </summary>
    public static async Task ZasejAsync(
        AppDbContext db, OponenturaSprava sprava, ILogger log, CancellationToken ct = default)
    {
        await OdeberAsync(db, Odebrane, log, ct);

        var serie = await db.Serie
            .OrderByDescending(s => s.Rok)
            .Select(s => new { s.Id, s.Slug })
            .FirstOrDefaultAsync(ct);

        if (serie is null)
        {
            log.LogInformation("Žádný ročník, sada otázek {Slug} se nezaseje", Slug);
            return;
        }

        // Existující sada se nepřepisuje: texty v ní mohly být po zasetí
        // opravené koncovým bodem a start aplikace není důvod, aby se
        // vrátily zpátky k tomu, co leží v repozitáři.
        if (await db.Sady.AnyAsync(s => s.SerieId == serie.Id && s.Slug == Slug, ct))
            return;

        var (slug, pridano, _) = await sprava.ZalozAsync(serie.Id, Obsah(), ct);
        log.LogInformation(
            "Sada otázek {Slug} zaseta do ročníku {Serie}: {Pridano} otázek",
            slug, serie.Slug, pridano);
    }

    /// <summary>
    /// Odstraní sady s těmihle slugy, které nemají nahrávku — ve všech
    /// ročnících. Slugy jsou parametr kvůli zkouškám: ty sdílejí databázi
    /// a nesmí si navzájem mazat sady.
    /// </summary>
    public static async Task OdeberAsync(
        AppDbContext db, IReadOnlyCollection<string> slugy, ILogger log, CancellationToken ct = default)
    {
        var sady = await db.Sady
            .Where(s => slugy.Contains(s.Slug))
            .ToListAsync(ct);

        foreach (var sada in sady)
        {
            var nahravek = await db.HlasoveOdpovedi
                .CountAsync(h => h.Otazka!.SadaId == sada.Id, ct);
            if (nahravek > 0)
            {
                log.LogWarning(
                    "Sada otázek {Slug} má {Nahravek} nahrávek, takže zůstává; smaž je nejdřív z obrazovky",
                    sada.Slug, nahravek);
                continue;
            }

            db.Sady.Remove(sada);
            log.LogInformation("Sada otázek {Slug} odstraněna, její otázky už neplatí", sada.Slug);
        }

        await db.SaveChangesAsync(ct);
    }
}
