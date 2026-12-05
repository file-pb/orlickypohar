using Microsoft.EntityFrameworkCore;
using Npgsql;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Import;

namespace OrlickyPohar.Api.Features.Appka;

/// <summary>Co CI pošle po publikaci aktualizace.</summary>
/// <param name="Platforma"><c>android</c> nebo <c>ios</c>.</param>
/// <param name="Kanal">Kanál Expa, do kterého aktualizace šla.</param>
/// <param name="Otisk">Otisk nativní části (<c>runtimeVersion</c>).</param>
/// <param name="Aktualizace">ID aktualizace PRO DANOU PLATFORMU (pole <c>id</c> položky
/// s touto platformou ve výstupu <c>eas update --json</c>), NE ID skupiny (<c>group</c>).
/// Totéž ID telefon hlásí jako <c>Updates.updateId</c> v hlavičce X-Appka-Verze —
/// s ID skupiny by se nesešlo nic a všechny telefony by vyšly jako stará aktualizace.</param>
/// <param name="Commit">Commit, ze kterého aktualizace je.</param>
public record ZapisPublikaceAppky(
    string Platforma, string Kanal, string Otisk, string Aktualizace, string? Commit);

public record ZapisPublikaceAppkyVysledek(bool Nove);

/// <summary>Jedna publikace do kanálu, jak ji čte CI.</summary>
/// <param name="Aktualizace">ID aktualizace pro platformu, totéž, které hlásí telefon.</param>
/// <param name="Commit">Commit, ze kterého aktualizace je.</param>
/// <param name="PublikovanoV">Kdy přišel první zápis, v UTC.</param>
public record PublikaceVKanaluDto(Guid Aktualizace, string? Commit, DateTimeOffset PublikovanoV);

public static class PublikaceAppkyEndpoints
{
    /// <summary>
    /// Kolik posledních publikací jedné kombinace se CI vydá. Hledá v nich
    /// nejnovější commit podle historie gitu; ten mezi posledními je vždycky,
    /// dokud po něm nepřijde dvě stě ručních návratů.
    /// </summary>
    public const int NejvicVKanalu = 200;

    public static void MapPublikaceAppky(this IEndpointRouteBuilder app)
    {
        app.MapNavratAppky();

        app.MapGet("/appka/publikace", CtiAsync)
            .WithTags("Appka")
            .Produces<List<PublikaceVKanaluDto>>()
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .WithSummary("Publikace appky do jednoho kanálu pro platformu a otisk, pro CI")
            .WithDescription(
                "Chráněno tokenem v hlavičce X-Vydani-Token, stejným jako zápis. " +
                $"Nejvýš {NejvicVKanalu} posledních, od posledního zápisu. CI z nich bere " +
                "nejnovější commit, který do kanálu kdy publikovalo — podle historie gitu, " +
                "ne podle času zápisu — a pozná tak ruční návrat kanálu na starší aktualizaci.");

        app.MapPost("/appka/publikace", ZapisAsync)
            .WithTags("Appka")
            .Produces<ZapisPublikaceAppkyVysledek>()
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .WithSummary("Zápis publikované aktualizace appky z CI")
            .WithDescription(
                "Chráněno tokenem v hlavičce X-Vydani-Token, stejným jako zápis vydání. " +
                "Idempotentní podle platformy, kanálu, otisku a aktualizace: opakované " +
                "odeslání téhož nic nezdvojí a čas prvního zápisu zůstane, posune se jen " +
                "čas, kdy byla aktualizace v kanálu viděna naposledy. Podle něj pozná " +
                "přehled flotily, co kanál vydává teď, i po ručním návratu kanálu.");
    }

    /// <summary>
    /// <b>Token dřív než tvar.</b> Stejné pořadí jako u vydání: bez tokenu
    /// se odpovídá 401 a o tom, co by v těle vadilo, se nemluví.
    /// </summary>
    private static async Task<IResult> ZapisAsync(
        ZapisPublikaceAppky vstup, HttpContext ctx, AppDbContext db, IConfiguration config,
        TimeProvider cas, CancellationToken ct)
    {
        switch (ImportniToken.Over(ctx, config["Appka:Token"], VydaniAppkyEndpoints.Hlavicka))
        {
            case StavTokenu.Nenakonfigurovan:
                return Results.Problem(
                    "Zápis publikace není nakonfigurovaný.", statusCode: StatusCodes.Status503ServiceUnavailable);
            case StavTokenu.Nesedi:
                return Results.Unauthorized();
        }

        if (Chyba(vstup) is { } chyba) return Results.BadRequest(new { error = chyba });

        return Results.Ok(await UlozAsync(db, vstup, cas.GetUtcNow(), ct));
    }

    /// <summary>
    /// <b>Proč čtení existuje</b> (27. 11. 2026, po nezávislé kontrole CI).
    /// <c>eas update:rollback</c>, <c>republish</c> i <c>delete</c> vrátí do
    /// kanálu předchozí skupinu i s jejím starým commitem. Kanál pak vydává A,
    /// přestože CI naposledy publikovalo B, potomka A — a rozhodnutí podle
    /// toho, co kanál vydává, by nejbližším pushem poslalo telefonům vadné B
    /// zpátky. Tady se CI dozví, co sem kdy publikovalo.
    /// <para>
    /// <b>Vrací seznam, ne jeden záznam.</b> Dorovnání v CI zapisuje i to, co
    /// kanál vydává po ručním návratu, takže poslední zápis může nést starší
    /// commit. Nejnovější podle historie gitu pozná jen CI; server repozitář
    /// nemá.
    /// </para>
    /// <para>
    /// Parametry nejsou povinné ve vazbě, ale až v kontrole: chybějící by
    /// jinak vrátil 400 dřív, než se ověří token.
    /// </para>
    /// </summary>
    private static async Task<IResult> CtiAsync(
        string? kanal, string? platforma, string? otisk, HttpContext ctx, AppDbContext db,
        IConfiguration config, CancellationToken ct)
    {
        switch (ImportniToken.Over(ctx, config["Appka:Token"], VydaniAppkyEndpoints.Hlavicka))
        {
            case StavTokenu.Nenakonfigurovan:
                return Results.Problem(
                    "Čtení publikací není nakonfigurované.", statusCode: StatusCodes.Status503ServiceUnavailable);
            case StavTokenu.Nesedi:
                return Results.Unauthorized();
        }

        if (ChybaKanalu(platforma, kanal, otisk) is { } chyba) return Results.BadRequest(new { error = chyba });

        var publikace = await db.PublikaceAppky.AsNoTracking()
            .Where(p => p.Platforma == platforma && p.Kanal == kanal && p.Otisk == otisk)
            .OrderByDescending(p => p.PublikovanoV).ThenByDescending(p => p.Id)
            .Take(NejvicVKanalu)
            .Select(p => new PublikaceVKanaluDto(p.Aktualizace, p.Commit, p.PublikovanoV))
            .ToListAsync(ct);

        return Results.Ok(publikace);
    }

    /// <summary>
    /// Co na zápisu nesedí, nebo <c>null</c>. Česky a po polích: volá to
    /// skript v CI a z holé čtyřistovky by se příčina hledala v logu serveru.
    /// </summary>
    public static string? Chyba(ZapisPublikaceAppky v)
    {
        if (ChybaKanalu(v.Platforma, v.Kanal, v.Otisk) is { } chyba) return chyba;
        // Nulový identifikátor by se shodl s každým telefonem, který žádný
        // nehlásí — a ten by pak vypadal aktuálně.
        if (!Guid.TryParseExact(v.Aktualizace, "D", out var id) || id == Guid.Empty)
            return "Aktualizace musí být UUID ve tvaru 8-4-4-4-12.";
        if (v.Commit is not null && !VydaniAppkyEndpoints.Commit().IsMatch(v.Commit))
            return "Commit musí být hash z gitu.";
        return null;
    }

    /// <summary>Kombinace platforma × kanál × otisk. Sdílí ji zápis i čtení.</summary>
    public static string? ChybaKanalu(string? platforma, string? kanal, string? otisk)
    {
        if (platforma is null || !VydaniAppkyEndpoints.Platformy.Contains(platforma))
            return $"Platforma „{platforma}“ není android ani ios.";
        // Kanál se porovnává s tím, co hlásí telefon. Publikace bez kanálu
        // neexistuje — prázdný ho smí mít jen telefon, který žádný nemá.
        if (string.IsNullOrEmpty(kanal) || !VerzeAppky.TvarKanalu().IsMatch(kanal))
            return $"Kanál musí být 1–{VerzeAppky.KanalNejvic} znaků z malých písmen, číslic a pomlčky.";
        if (otisk is null || !VydaniAppkyEndpoints.Otisk().IsMatch(otisk))
            return "Otisk musí být 1–64 znaků z písmen, číslic, tečky, pomlčky a podtržítka.";
        return null;
    }

    /// <summary>
    /// Upsert podle přirozeného klíče. Čas prvního zápisu zůstává —
    /// opakované odeslání téže aktualizace není nová publikace.
    /// <para>
    /// <b>Souběh dvou stejných zápisů dopadne jako opakování.</b> Oba se
    /// zeptají, oba nic nenajdou a jeden narazí na unikátní index; pro CI by
    /// pětistovka znamenala červený krok nad publikací, která je v pořádku.
    /// </para>
    /// <para>
    /// <b>Opakovaný zápis posune <see cref="PublikaceAppky.VidenoV"/></b>
    /// (5. 12. 2026). Po <c>eas update:delete</c> vydává kanál zase starší
    /// skupinu i s jejím starým ID; řádek už existuje, čas publikace zůstane,
    /// ale „naposledy viděno" se posune a přehled flotily ji zase bere jako
    /// poslední. Do 5. 12. tu zůstávala poslední ta smazaná.
    /// </para>
    /// </summary>
    public static async Task<ZapisPublikaceAppkyVysledek> UlozAsync(
        AppDbContext db, ZapisPublikaceAppky v, DateTimeOffset ted, CancellationToken ct)
    {
        var aktualizace = Guid.ParseExact(v.Aktualizace, "D");
        var radek = await db.PublikaceAppky.FirstOrDefaultAsync(
            x => x.Platforma == v.Platforma && x.Kanal == v.Kanal && x.Otisk == v.Otisk
                 && x.Aktualizace == aktualizace, ct);

        if (radek is not null)
        {
            radek.Commit = v.Commit ?? radek.Commit;
            radek.VidenoV = ted.ToUniversalTime();
            await db.SaveChangesAsync(ct);
            return new ZapisPublikaceAppkyVysledek(false);
        }

        db.PublikaceAppky.Add(new PublikaceAppky
        {
            Platforma = v.Platforma,
            Kanal = v.Kanal,
            Otisk = v.Otisk,
            Aktualizace = aktualizace,
            Commit = v.Commit,
            PublikovanoV = ted.ToUniversalTime(),
            VidenoV = ted.ToUniversalTime(),
        });

        try
        {
            await db.SaveChangesAsync(ct);
            return new ZapisPublikaceAppkyVysledek(true);
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException
                                          {
                                              SqlState: PostgresErrorCodes.UniqueViolation,
                                          })
        {
            return new ZapisPublikaceAppkyVysledek(false);
        }
    }
}
