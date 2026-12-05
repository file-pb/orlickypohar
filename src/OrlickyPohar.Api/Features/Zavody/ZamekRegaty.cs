using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>
/// <b>Jedno zamykací pořadí pro všechno, co mění sadu regaty</b> (ZAVER,
/// bod 8; seznam cest v <c>9-rizika-kolo2.md</c>, „Kde jsme se shodli"):
/// nejdřív řádek regaty, potom její rozjížďky, vždycky podle <c>Id</c>
/// vzestupně. Dvě cesty, které by zamykaly v opačném pořadí, by se
/// navzájem zablokovaly — a PostgreSQL by jednu z nich zabil uprostřed.
/// <para>
/// Volá se uvnitř transakce. Zámky drží do jejího konce; opakované
/// zamčení v téže transakci nic nestojí, takže vnořená cesta (konec dne
/// volá přechod stavu) se zamknout smí znovu.
/// </para>
/// </summary>
public static class ZamekRegaty
{
    /// <summary>Zamkne regatu a všechny její rozjížďky.</summary>
    public static async Task ZamkniAsync(AppDbContext db, int zavodId, CancellationToken ct)
    {
        await db.Database.ExecuteSqlAsync(
            $"SELECT 1 FROM \"Zavody\" WHERE \"Id\" = {zavodId} FOR UPDATE", ct);
        await db.Database.ExecuteSqlAsync(
            $"SELECT 1 FROM \"Rozjizdky\" WHERE \"ZavodId\" = {zavodId} ORDER BY \"Id\" FOR UPDATE", ct);
    }

    /// <summary>
    /// Zamkne víc regat naráz — import, deaktivace lodi. Regaty podle
    /// <c>Id</c>, potom rozjížďky všech podle <c>Id</c>; jinak by dvě takové
    /// cesty nad týmiž regatami uvízly jedna na druhé.
    /// </summary>
    public static async Task ZamkniAsync(AppDbContext db, IReadOnlyCollection<int> zavody, CancellationToken ct)
    {
        if (zavody.Count == 0) return;
        var ids = zavody.Distinct().Order().ToArray();
        await db.Database.ExecuteSqlAsync(
            $"SELECT 1 FROM \"Zavody\" WHERE \"Id\" = ANY({ids}) ORDER BY \"Id\" FOR UPDATE", ct);
        await db.Database.ExecuteSqlAsync(
            $"SELECT 1 FROM \"Rozjizdky\" WHERE \"ZavodId\" = ANY({ids}) ORDER BY \"Id\" FOR UPDATE", ct);
    }

    /// <summary>
    /// Transakce pro cestu, která může být volaná samostatně i zevnitř jiné
    /// (konec dne volá přechod stavu). Vrací <c>null</c>, když už transakce
    /// běží — pak ji vlastní volající a zámky drží on.
    /// </summary>
    public static async Task<Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction?> ZacniAsync(
        AppDbContext db, CancellationToken ct) =>
        db.Database.CurrentTransaction is null ? await db.Database.BeginTransactionAsync(ct) : null;

    /// <summary>Je regata uznaná? Čte se pod zámkem, z databáze, ne ze sledované entity.</summary>
    public static Task<bool> UznanaAsync(AppDbContext db, int zavodId, CancellationToken ct) =>
        db.Zavody.Where(z => z.Id == zavodId).Select(z => z.VysledkyUznanoV != null).FirstOrDefaultAsync(ct);
}
