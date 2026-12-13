using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;

namespace OrlickyPohar.Api.Features.Trenink;

/// <summary>
/// Vrátí trénovací ročník do výchozího stavu: smaže ho celý a založí znovu
/// z <see cref="TreninkovaRegata"/>.
/// <para>
/// <b>Smazat a založit, ne přepsat importem.</b> Import srovná to, co sám
/// vede — přihlášky, regaty, rozjížďky, výsledky —, jenže den regaty po sobě
/// nechává i trasy, polohy, tratě, zprávy, okna regaty a zápisy úkonů.
/// Nulování, které je přehlédne, trénink po pár dnech zanese; smazaný
/// ročník vezme s sebou všechno, co na něm viselo.
/// </para>
/// <para>
/// <b>Pojistka je příznak, ne adresa.</b> Smaže se jedině ročník, který má
/// <c>Trenink</c> — překlep ve slugu tak nemůže sáhnout na sezónu. Ročník
/// bez příznaku se neumaže ani nepřepíše a nulování skončí chybou.
/// </para>
/// <para>
/// <b>Oprávnění se přenesou.</b> Trénuje se ve správě, a tam se chodí přes
/// oprávnění k ročníku — jenže ta visí na smazaném ročníku a šla by s ním.
/// Kdo měl na trénink právo večer, má ho i ráno; oprávnění k jednotlivé
/// regatě se převede na nově založenou trénovací regatu.
/// </para>
/// <para>
/// <b>Lodě a osoby zůstávají.</b> Patří celé aplikaci, ne ročníku, a import
/// je najde podle jména — trénovací flotila se tedy nezakládá každou noc
/// znovu a nerozmnoží se.
/// </para>
/// </summary>
public static class NulovaniTreninku
{
    public record Vysledek(bool Smazan, string Serie, int Prihlasek, int Zavodu, int Opravneni);

    public static async Task<Vysledek> NulujAsync(
        AppDbContext db, DateOnly dnes, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);

        var byvaly = await db.Serie.FirstOrDefaultAsync(s => s.Slug == TreninkovaRegata.Slug, ct);
        if (byvaly is not null && !byvaly.Trenink)
            throw new InvalidOperationException(
                $"Ročník {TreninkovaRegata.Slug} není trénovací — nulování se ho nedotkne.");

        var prava = byvaly is null
            ? []
            : await db.Opravneni.Where(o => o.SerieId == byvaly.Id)
                .Select(o => new { o.UzivatelId, o.Role, o.ZavodId, o.UdelenoV })
                .ToListAsync(ct);

        if (byvaly is not null)
        {
            db.Serie.Remove(byvaly);
            await db.SaveChangesAsync(ct);
            // Kontext si drží smazané entity ročníku; import by na ně sáhl
            // a zapsal by je zpátky.
            db.ChangeTracker.Clear();
        }

        var vysledek = await ImportHandler.ZpracujAsync(db, TreninkovaRegata.Vstup(dnes), ct);
        await db.SaveChangesAsync(ct);

        var nova = await db.Serie.SingleAsync(s => s.Slug == TreninkovaRegata.Slug, ct);
        var novaRegata = await db.Zavody
            .Where(z => z.SerieId == nova.Id && z.Slug == TreninkovaRegata.SlugRegaty)
            .Select(z => (int?)z.Id)
            .SingleOrDefaultAsync(ct);
        foreach (var p in prava)
        {
            db.Opravneni.Add(new Opravneni
            {
                UzivatelId = p.UzivatelId,
                Role = p.Role,
                SerieId = nova.Id,
                // Právo k jedné regatě se přenese na tu novou; jiná v ročníku
                // není, takže by se jinak zahodilo.
                ZavodId = p.ZavodId is null ? null : novaRegata,
                UdelenoV = p.UdelenoV,
            });
        }

        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return new Vysledek(byvaly is not null, vysledek.Serie,
            vysledek.Prihlasky.Nove, vysledek.Zavody.Nove, prava.Count);
    }
}
