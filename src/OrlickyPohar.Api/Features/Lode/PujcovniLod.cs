using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Lode;

/// <summary>
/// Půjčovna jako majitel lodi (konzilium půjčovní lodi, ZAVER bod 8):
/// <see cref="Osoba"/> s názvem firmy v <see cref="Osoba.Jmeno"/>, prázdným
/// příjmením a bez účtu. Slovo „půjčovna“ do dat nepatří — skládá ho
/// obrazovka ze značky lodi.
/// </summary>
public static class Pujcovny
{
    /// <summary>Proč k půjčovní lodi nevznikne kapitán ani stálá posádka.</summary>
    public const string Pujcovni =
        "Půjčovní loď kapitána ani stálou posádku nemá. Posádka dostane QR na regatu.";

    /// <summary>Převzetí a registrace půjčovní lodi (ZAVER bod 5).</summary>
    public const string PujcovniMajitel = "Půjčovní loď; o majiteli rozhoduje správce ročníku.";

    /// <summary>
    /// Osoba půjčovny podle názvu. Jedna půjčovna má víc lodí, takže se
    /// hledá — ale jen mezi osobami bez účtu, jako u majitele z formuláře:
    /// osoba s účtem by tím dostala cizí loď.
    /// </summary>
    public static async Task<Osoba> NajdiNeboZalozAsync(AppDbContext db, string nazev, CancellationToken ct)
    {
        var jmeno = nazev.Trim();
        return await db.Osoby.FirstOrDefaultAsync(
                   o => o.Jmeno == jmeno && o.Prijmeni == "" && o.UserId == null, ct)
               ?? db.Osoby.Local.FirstOrDefault(o => o.Jmeno == jmeno && o.Prijmeni == "" && o.UserId == null)
               ?? db.Osoby.Add(new Osoba { Jmeno = jmeno, Prijmeni = "" }).Entity;
    }
}

/// <summary>Značka půjčovní lodi, jak ji posílá správce ročníku.</summary>
public record PujcovniVstup(bool Pujcovni);

/// <summary>
/// <b>Značku u lodi, která už v poháru je, přepíná jen správce ročníku</b>
/// (konzilium půjčovní lodi, bod 4 a Filipovo rozhodnutí), se záznamem kdo
/// a kdy.
/// <para>
/// <b>Zapnutí v téže transakci uklidí</b> všechno, co by u lodi drželo
/// trvalý přístup: stálé klíče a nevyužité stálé pozvánky, vazby Kapitán
/// a Posádka (i dnešní trvalé kapitány od stolu), připojovací kódy
/// a zamluvení, čekající nároky i převzetí. Majitel s účtem spadne na
/// fanouška — půjčovna majitelská práva nemá (bod 8). Úklid jde podle lodi,
/// ne podle vydavatele: klíč, který vydala posádka, by jinak přežil
/// (9-rizika, kolo 1, bod 4).
/// </para>
/// <para>
/// Každé odebrání vazby zapíše <see cref="ZmenaRoleKLodi"/> s <c>Nova =
/// null</c> — bez toho by ji párování při dalším přihlášení vrátilo.
/// <b>Sundání značky nic neoživí</b>: odebraný klíč zůstává odebraný, jen
/// půjde vydávat znovu.
/// </para>
/// </summary>
public class PujcovniSprava(AppDbContext db, TimeProvider cas, ILogger<PujcovniSprava> log)
{
    /// <summary>Nastaví nebo sundá značku. Vrací text chyby, nebo <c>null</c>.</summary>
    public async Task<string?> NastavAsync(int lodId, bool pujcovni, Guid kdo, CancellationToken ct)
    {
        await using var transakce = await db.Database.BeginTransactionAsync(ct);
        await VazbyLodi.ZamkniLodAsync(db, lodId, ct);

        var lod = await db.Lode.FirstOrDefaultAsync(l => l.Id == lodId, ct);
        if (lod is null) return "Taková loď tu není.";
        if (lod.Pujcovni == pujcovni) return null;

        var ted = cas.GetUtcNow();
        if (pujcovni)
        {
            await UklidAsync(lodId, kdo, ted, ct);
            // Vazby musí být pryč dřív, než se značka zapíše: trigger
            // `pujcovni_az_po_uklidu` zapnutí nad trvalou vazbou odmítne.
            await db.SaveChangesAsync(ct);
        }

        lod.Pujcovni = pujcovni;
        lod.PujcovniZmenilId = kdo;
        lod.PujcovniZmenenoV = ted;
        await db.SaveChangesAsync(ct);
        await transakce.CommitAsync(ct);

        log.LogInformation("Správce {Kdo} {Co} značku půjčovní u lodi {Lod}",
            kdo, pujcovni ? "nastavil" : "sundal", lodId);
        return null;
    }

    private async Task UklidAsync(int lodId, Guid kdo, DateTimeOffset ted, CancellationToken ct)
    {
        var vazby = await db.VazbyKLodim
            .Where(v => v.LodId == lodId && v.Role != RoleKLodi.Fanousek)
            .ToListAsync(ct);
        foreach (var v in vazby)
        {
            if (v.Role == RoleKLodi.Majitel)
            {
                VazbyLodi.Zaznamenej(db, lodId, v.UzivatelId, v.Role, RoleKLodi.Fanousek, kdo, ted);
                v.Role = RoleKLodi.Fanousek;
                v.RoleUrcilId = kdo;
                v.RoleUrcenaV = ted;
            }
            else
            {
                VazbyLodi.Zaznamenej(db, lodId, v.UzivatelId, v.Role, null, kdo, ted);
                db.VazbyKLodim.Remove(v);
            }
        }

        // Stálé klíče (bez konce platnosti) zaniknou; klíč na regatu skončí sám.
        await db.Klice
            .Where(k => k.LodId == lodId && k.PlatiDo == null && k.OdebranV == null)
            .ExecuteUpdateAsync(x => x.SetProperty(k => k.OdebranV, ted), ct);
        await db.Pozvanky
            .Where(p => p.LodId == lodId && p.ZavodId == null && p.UplatnenaV == null && p.PlatiDo > ted)
            .ExecuteUpdateAsync(x => x.SetProperty(p => p.PlatiDo, ted), ct);

        await db.ZamluveniKodu
            .Where(z => z.Kod!.LodId == lodId && z.UplatnenoV == null && z.PlatiDo > ted)
            .ExecuteUpdateAsync(x => x.SetProperty(z => z.PlatiDo, ted), ct);
        await db.PripojovaciKody
            .Where(k => k.LodId == lodId && k.PlatiDo > ted)
            .ExecuteUpdateAsync(x => x.SetProperty(k => k.PlatiDo, ted), ct);

        // Čekající nároky i převzetí: zamítnuté správcem, ať žadatel ví, na čem je.
        await db.Naroky
            .Where(n => n.LodId == lodId && n.RozhodnutoV == null)
            .ExecuteUpdateAsync(x => x
                .SetProperty(n => n.RozhodnutoV, ted)
                .SetProperty(n => n.RozhodlId, kdo)
                .SetProperty(n => n.Prijat, false), ct);
    }
}
