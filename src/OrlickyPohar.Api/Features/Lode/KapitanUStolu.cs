using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Sprava;

namespace OrlickyPohar.Api.Features.Lode;

/// <summary>
/// <b>Kapitán do appky u stolu.</b> Kapitán bez účtu přijde k prezenci;
/// pořadatel nebo rozhodčí mu jedním úkonem založí účet, udělá ho kapitánem
/// lodi a ukáže QR, kterým si napojí appku. Další QR do posádky si kapitán
/// vydává sám.
/// <para>
/// <b>Účet u poskytovatele zakládá web</b>, ne API — API poskytovatele
/// identity nezná (pravidlo platformy č. 5). Sem přijde jen <c>sub</c>
/// nového účtu; vydavatele API vezme z tokenu toho, kdo u stolu sedí. Účet
/// tedy vzniká u téhož poskytovatele, u kterého je přihlášený pořadatel,
/// a dvojice <c>(iss, sub)</c> se nedá podstrčit s cizím vydavatelem.
/// </para>
/// <para>
/// <b>Proč to smí pořadatel regaty i rozhodčí</b>, když kapitánství jinak
/// uděluje jen správce ročníku (oponentura 5. 10. 2026): Filip, 9. 12. 2026.
/// Výjimka je úzká, aby pověření k jedné regatě nesahalo na vztahy, které
/// už někdo vybudoval:
/// </para>
/// <list type="number">
/// <item>loď musí být na téhle regatě přihlášená,</item>
/// <item>loď <b>nesmí mít odpovědného</b> (majitele ani kapitána) —
/// přepsat kapitána smí dál jen správce ročníku,</item>
/// <item>účet musí být <b>nový</b>: dvojici <c>(iss, sub)</c>, kterou
/// aplikace už zná, kód napojení nevydá. Jinak by pořadatel, který zná
/// cizí <c>sub</c>, dostal QR k cizímu účtu i s jeho rolemi.</item>
/// </list>
/// </summary>
public class KapitanUStoluSprava(
    AppDbContext db, KliceUctuSprava klice, TimeProvider cas, ILogger<KapitanUStoluSprava> log)
{
    public const string UzZnamy =
        "Tenhle účet už u nás je. Kapitán si QR ukáže sám v Můj účet; kapitánem ho udělá správce ročníku.";

    public const string MaKapitana =
        "Loď už kapitána má. Změnit ho smí jen správce ročníku.";

    /// <summary>
    /// Půjčovní loď kapitána nemá (konzilium půjčovní lodi, ZAVER bod 1):
    /// posádka dostane od stolu QR na regatu, ne účet s trvalou vazbou.
    /// </summary>
    public const string Pujcovni =
        "Půjčovní loď kapitána nemá. Posádce dej QR na regatu.";

    /// <summary>
    /// Založí účet, udělá kapitána a vystaví kód napojení. Vrací kód, nebo
    /// chybu k zobrazení; <c>(null, null)</c> znamená, že přihláška na
    /// regatě není.
    /// </summary>
    public async Task<(NapojeniKodDto? Kod, string? Chyba)> ZalozAsync(
        int zavodId, int prihlaskaId, string issuer, KapitanUStoluVstup vstup, Guid kdo,
        CancellationToken ct)
    {
        var subjekt = vstup.Subjekt?.Trim();
        var email = vstup.Email?.Trim();
        var jmeno = vstup.Jmeno?.Trim();
        if (string.IsNullOrEmpty(subjekt)) return (null, "Chybí identifikátor nového účtu.");
        if (string.IsNullOrEmpty(email) || !email.Contains('@')) return (null, "Chybí e-mail kapitána.");

        // Loď se bere z přihlášky, která je na téhle regatě — ne z přihlášky
        // kdekoliv v ročníku.
        var lodId = await db.Ucasti
            .Where(u => u.ZavodId == zavodId && u.PrihlaskaId == prihlaskaId)
            .Select(u => (int?)u.Prihlaska!.LodId)
            .FirstOrDefaultAsync(ct);
        if (lodId is null) return (null, null);

        await using var transakce = await db.Database.BeginTransactionAsync(ct);
        await VazbyLodi.ZamkniLodAsync(db, lodId.Value, ct);

        if (await VazbyLodi.PujcovniAsync(db, lodId.Value, ct)) return (null, Pujcovni);

        if (await db.VazbyKLodim.AnyAsync(
                v => v.LodId == lodId && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan), ct))
            return (null, MaKapitana);

        if (await db.Vazby.AnyAsync(v => v.Issuer == issuer && v.Subject == subjekt, ct))
            return (null, UzZnamy);

        var ted = cas.GetUtcNow();
        var uzivatel = new Uzivatel
        {
            Id = Guid.CreateVersion7(),
            Zobrazovane = string.IsNullOrEmpty(jmeno) ? email : jmeno,
            Email = email,
            // Potvrzení přijde od poskytovatele s prvním přihlášením.
            EmailOvereno = false,
            ZalozenV = ted,
        };
        db.Uzivatele.Add(uzivatel);
        db.Vazby.Add(new UcetVazba { Issuer = issuer, Subject = subjekt, Uzivatel = uzivatel, ZalozenV = ted });
        db.VazbyKLodim.Add(new VazbaKLodi
        {
            LodId = lodId.Value,
            UzivatelId = uzivatel.Id,
            Role = RoleKLodi.Kapitan,
            Puvod = PuvodVazby.UStolu,
            VzniklaV = ted,
            PotvrdilId = kdo,
            RoleUrcilId = kdo,
            RoleUrcenaV = ted,
        });
        VazbyLodi.Zaznamenej(db, lodId.Value, uzivatel.Id, null, RoleKLodi.Kapitan, kdo, ted);
        await db.SaveChangesAsync(ct);

        var kod = await klice.VystavKodAsync(uzivatel.Id, ct);
        await transakce.CommitAsync(ct);

        log.LogInformation("U stolu {Kdo} založil účet {Uzivatel} a udělal ho kapitánem lodi {Lod}",
            kdo, uzivatel.Id, lodId);
        return (kod, null);
    }
}

/// <summary>
/// Nový účet kapitána. <c>Subjekt</c> je <c>sub</c>, pod kterým ho právě
/// založil poskytovatel identity.
/// </summary>
public record KapitanUStoluVstup(string Subjekt, string Email, string? Jmeno = null);

public static class KapitanUStoluEndpoints
{
    public static void MapKapitanUStolu(this IEndpointRouteBuilder app)
    {
        app.MapSpravu("/sprava/serie/{serie}/zastavky/{zavod}/lode")
            .MapPost("/{prihlaska:int}/kapitan-u-stolu", ZalozAsync)
            .Produces<NapojeniKodDto>()
            .WithSummary("Kapitán do appky u stolu: nový účet, kapitánství a kód napojení")
            .WithDescription(
                "Pořadatel regaty nebo rozhodčí ročníku. Účet u poskytovatele identity založí " +
                "volající předem a pošle jeho subjekt; vydavatel se bere z tokenu volajícího. " +
                "Jen loď přihlášená na regatu a bez majitele i kapitána, jen účet, který aplikace " +
                "ještě nezná. Vrací jednorázový kód napojení telefonu na nový účet.");
    }

    private static async Task<IResult> ZalozAsync(
        string serie, string zavod, int prihlaska, KapitanUStoluVstup vstup, ClaimsPrincipal kdo,
        Rozsahy rozsahy, KapitanUStoluSprava sprava, CancellationToken ct)
    {
        if (await rozsahy.NajdiAsync(serie, zavod, ct) is not { ZavodId: not null } rozsah)
            return Results.NotFound();

        var poradatel = await rozsahy.SmiAsync(
            kdo, new Pozadavek(Role.Organizator, rozsah.SerieId, rozsah.ZavodId), ct);
        var rozhodci = await rozsahy.SmiAsync(kdo, new Pozadavek(Role.Rozhodci, rozsah.SerieId), ct);
        if (!poradatel && !rozhodci) return Results.Forbid();

        // Telefon napojený klíčem žádného vydavatele nemá — účet u stolu
        // zakládá jen člověk přihlášený přes poskytovatele.
        if (kdo.Ucet() is not { } ucet) return Results.Forbid();
        if (await rozsahy.UzivatelIdAsync(kdo, ct) is not { } volajici) return Results.Unauthorized();

        var (kod, chyba) = await sprava.ZalozAsync(
            rozsah.ZavodId.Value, prihlaska, ucet.Issuer, vstup, volajici, ct);
        if (chyba is not null) return Results.BadRequest(new { error = chyba });
        return kod is null ? Results.NotFound() : Results.Ok(kod);
    }
}
