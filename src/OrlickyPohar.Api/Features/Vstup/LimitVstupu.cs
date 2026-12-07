using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Import;

namespace OrlickyPohar.Api.Features.Vstup;

/// <summary>Co web posílá, než založí účet. <c>Email</c> u <c>/vstup/odeslano</c>.</summary>
public record PokusVstup(string Ip, string Email);

public record OdeslanoVstup(string Email);

/// <summary><c>Duvod</c>: <c>ip</c>, <c>email</c>, nebo <c>vsichni</c>; prázdné, když smí.</summary>
public record PokusVysledek(bool Smi, string? Duvod);

/// <summary>
/// <b>Limity vstupu v databázi</b> (konzilium vstup návštěvníka, 7. 12. 2026,
/// ZAVER bod 7).
/// <para>
/// Web zakládá účty u poskytovatele sám a každý účet znamená ověřovací mail.
/// Pošta ze Zitadelu má na platformě strop 30 za hodinu (<c>egress.sh</c>)
/// a co je nad něj, se zahodí — skript s vymyšlenými adresami by tak umlčel
/// ověření i obnovu hesla všem. Limit v paměti webu to nezastavil: bral IP
/// z hlavičky, kterou píše klient, a restart ho vynuloval.
/// </para>
/// <para>
/// Tři stropy, všechny se kontrolují <b>před</b> založením účtu:
/// <list type="bullet">
/// <item><see cref="NejvicZIp"/> pokusů za hodinu z jedné IP — zastaví skript;</item>
/// <item><see cref="NejvicNaEmail"/> mail za 24 h na adresu — nikdo nezasype cizí schránku;</item>
/// <item><see cref="NejvicUctu"/> nových účtů za hodinu celkem — zbytek stropu pošty
///   zůstane na obnovu hesla, i kdyby skript měnil adresy.</item>
/// </list>
/// Pokus z IP se zapíše hned (i nepovedený). Mail a účet až po
/// <c>/vstup/odeslano</c>, tedy když poskytovatel účet opravdu založil:
/// slabé heslo nebo překlep v hesle nesmí člověka zamknout na den.
/// </para>
/// <para>
/// Souběh drží transakční zámek v Postgresu: dva pokusy z jedné IP ve stejné
/// chvíli by jinak oba viděly počet pod stropem.
/// </para>
/// </summary>
public static class LimitVstupu
{
    public const string Hlavicka = "X-Web-Token";
    public const int NejvicZIp = 10;
    public const int NejvicNaEmail = 1;
    public const int NejvicUctu = 20;

    /// <summary>Jak dlouho se pokusy drží. Nejdelší okno je den, dva dny jsou rezerva.</summary>
    public static readonly TimeSpan Drzet = TimeSpan.FromDays(2);

    public static void MapVstup(this IEndpointRouteBuilder app)
    {
        app.MapPost("/vstup/pokus", PokusAsync)
            .WithTags("Vstup")
            .Produces<PokusVysledek>()
            .WithSummary("Smí web založit účet? Zapíše pokus z IP.")
            .WithDescription("Jen pro web, chráněno hlavičkou " + Hlavicka + ". Mail ani účet nezapisuje.");

        app.MapPost("/vstup/odeslano", OdeslanoAsync)
            .WithTags("Vstup")
            .Produces(StatusCodes.Status204NoContent)
            .WithSummary("Účet je založený a mail odešel — zapíše adresu a účet.")
            .WithDescription("Jen pro web, chráněno hlavičkou " + Hlavicka + ".");
    }

    /// <summary>Otisk adresy: SHA-256 z oříznuté adresy malými písmeny, hexadecimálně.</summary>
    public static string Otisk(string email) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(email.Trim().ToLowerInvariant())));

    /// <summary>Odmítnutí bez platného tokenu webu; <c>null</c>, když token sedí.</summary>
    internal static IResult? Odmitni(HttpContext ctx, IConfiguration config) =>
        ImportniToken.Over(ctx, config["Web:Token"], Hlavicka) switch
        {
            StavTokenu.Nenakonfigurovan => Results.Problem(
                "Limity vstupu nejsou nakonfigurované.", statusCode: StatusCodes.Status503ServiceUnavailable),
            StavTokenu.Nesedi => Results.Unauthorized(),
            _ => null,
        };

    private static async Task<IResult> PokusAsync(
        PokusVstup v, HttpContext ctx, AppDbContext db, IConfiguration config, TimeProvider cas, CancellationToken ct)
    {
        if (Odmitni(ctx, config) is { } ne) return ne;
        if (string.IsNullOrWhiteSpace(v.Ip) || string.IsNullOrWhiteSpace(v.Email))
            return Results.BadRequest();
        return Results.Ok(await RozhodniAsync(db, v.Ip.Trim(), v.Email, cas.GetUtcNow(), ct));
    }

    /// <summary>Rozhodne a zapíše pokus z IP. Veřejné kvůli testům.</summary>
    public static async Task<PokusVysledek> RozhodniAsync(
        AppDbContext db, string ip, string email, DateTimeOffset ted, CancellationToken ct)
    {
        var ipKlic = ip.Length > PokusOVstup.KlicNejvic ? ip[..PokusOVstup.KlicNejvic] : ip;
        var otisk = Otisk(email);

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        // Jeden zámek na celý vstup: pokusů je málo a strop účtů je společný.
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(7120261207)", ct);

        string? duvod = null;
        if (await db.PokusyOVstup.CountAsync(
                p => p.Druh == DruhPokusu.Ip && p.Klic == ipKlic && p.Cas > ted.AddHours(-1) && p.Cas <= ted, ct) >= NejvicZIp)
            duvod = "ip";
        else if (await db.PokusyOVstup.CountAsync(
                     p => p.Druh == DruhPokusu.Email && p.Klic == otisk && p.Cas > ted.AddDays(-1) && p.Cas <= ted, ct) >= NejvicNaEmail)
            duvod = "email";
        else if (await db.PokusyOVstup.CountAsync(
                     p => p.Druh == DruhPokusu.Ucet && p.Cas > ted.AddHours(-1) && p.Cas <= ted, ct) >= NejvicUctu)
            duvod = "vsichni";

        // I odmítnutý pokus se počítá: jinak by skript mohl zkoušet donekonečna.
        db.PokusyOVstup.Add(new PokusOVstup { Druh = DruhPokusu.Ip, Klic = ipKlic, Cas = ted });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return new PokusVysledek(duvod is null, duvod);
    }

    private static async Task<IResult> OdeslanoAsync(
        OdeslanoVstup v, HttpContext ctx, AppDbContext db, IConfiguration config, TimeProvider cas, CancellationToken ct)
    {
        if (Odmitni(ctx, config) is { } ne) return ne;
        if (string.IsNullOrWhiteSpace(v.Email)) return Results.BadRequest();
        var ted = cas.GetUtcNow();
        db.PokusyOVstup.AddRange(
            new PokusOVstup { Druh = DruhPokusu.Email, Klic = Otisk(v.Email), Cas = ted },
            new PokusOVstup { Druh = DruhPokusu.Ucet, Klic = "", Cas = ted });
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }
}
