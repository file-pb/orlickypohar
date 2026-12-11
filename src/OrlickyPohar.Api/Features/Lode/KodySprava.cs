using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;

namespace OrlickyPohar.Api.Features.Lode;

/// <summary>
/// Vystavení připojovacího kódu a jeho uplatnění.
/// <para>
/// <b>Kód je přístupový údaj</b>, i když vypadá jako šest písmen z papíru:
/// kdo ho má, připojí se k lodi. Proto krátká platnost, kryptografický
/// generátor a žádné vypisování kódu do logu.
/// </para>
/// </summary>
public class KodySprava(AppDbContext db, TimeProvider cas, ILogger<KodySprava> log)
{
    /// <summary>
    /// Vystaví kód pro loď. Starý kód se neruší — posádka může mít rozdaný
    /// papír a dva platné kódy nikomu nevadí, oba za čtvrt hodiny vyprší.
    /// </summary>
    /// <param name="stropUctu">Kolik nových účtů z kódu smí vzniknout; pořadatel 0.</param>
    public async Task<KodDto> VystavAsync(int lodId, Guid kdo, CancellationToken ct, int stropUctu = 0)
    {
        var ted = cas.GetUtcNow();
        var kod = new PripojovaciKod
        {
            LodId = lodId,
            Kod = Kody.Novy(),
            VystavilId = kdo,
            VystavenV = ted,
            PlatiDo = ted + Kody.Platnost,
            StropUctu = Math.Clamp(stropUctu, 0, Kody.StropUctuNejvic),
        };

        db.PripojovaciKody.Add(kod);
        await db.SaveChangesAsync(ct);

        // Do logu jde loď, ne kód. Log čte víc lidí než ten, kdo kód dostal.
        log.LogInformation("Vystaven připojovací kód k lodi {Lod}", lodId);
        return new KodDto(kod.Kod, kod.PlatiDo);
    }

    /// <summary>
    /// <b>Náhled před přidáním</b> (appka, 11. 12. 2026): ke které lodi kód
    /// vede, a jestli už v její posádce účet je — bez zápisu. Appka po skenu
    /// ukáže loď a tlačítko; přidá teprve <see cref="PripojAsync"/>.
    /// <para>
    /// Chyby jsou tytéž jako u přidání, aby náhled neřekl víc než přidání
    /// samo: propadlý i vymyšlený kód dopadnou stejně.
    /// </para>
    /// </summary>
    public async Task<(PripojeniDto? Pripojeni, string? Chyba)> NahledAsync(
        string? zadany, Guid uzivatelId, CancellationToken ct)
    {
        var hledany = Kody.Uprav(zadany);
        if (hledany.Length != Kody.Delka) return (null, Kody.Neplatny);

        var ted = cas.GetUtcNow();
        var kod = await db.PripojovaciKody.AsNoTracking()
            .Include(k => k.Lod)
            .FirstOrDefaultAsync(k => k.Kod == hledany && k.PlatiDo > ted, ct);

        if (kod?.Lod is not { } lod) return (null, Kody.Neplatny);
        if (lod.Pujcovni) return (null, VazbyLodi.Pujcovni);

        var vazba = await db.VazbyKLodim.AsNoTracking()
            .FirstOrDefaultAsync(v => v.LodId == kod.LodId && v.UzivatelId == uzivatelId, ct);

        return vazba is not null
            ? (new PripojeniDto(lod.Id, lod.Nazev, vazba.Role, JizBylo: true), null)
            : (new PripojeniDto(lod.Id, lod.Nazev, Kody.RoleProNoveho, JizBylo: false), null);
    }

    /// <summary>
    /// Připojí účet k lodi podle kódu. Vrací, co se stalo, nebo chybu
    /// k zobrazení.
    /// <para>
    /// <b>Kód přidává posádku, nikdy kapitána</b> (viz
    /// <see cref="Kody.RoleProNoveho"/>). Kdo už u lodi roli má, o ni
    /// zadáním kódu nepřijde — ani tu, kterou mu určil správce.
    /// </para>
    /// </summary>
    public async Task<(PripojeniDto? Pripojeni, string? Chyba)> PripojAsync(
        string? zadany, Guid uzivatelId, CancellationToken ct)
    {
        var hledany = Kody.Uprav(zadany);
        if (hledany.Length != Kody.Delka) return (null, Kody.Neplatny);

        var ted = cas.GetUtcNow();
        var kod = await db.PripojovaciKody
            .Include(k => k.Lod)
            .FirstOrDefaultAsync(k => k.Kod == hledany && k.PlatiDo > ted, ct);

        // Propadlý i vymyšlený kód dávají tutéž odpověď: ať z ní nejde
        // vyčíst, že loď s takovým kódem existuje.
        if (kod?.Lod is not { } lod) return (null, Kody.Neplatny);
        // Půjčovní loď stálou posádku nemá (konzilium půjčovní lodi, bod 5).
        if (lod.Pujcovni) return (null, VazbyLodi.Pujcovni);

        var vazba = await db.VazbyKLodim
            .FirstOrDefaultAsync(v => v.LodId == kod.LodId && v.UzivatelId == uzivatelId, ct);

        if (vazba is not null)
            return (new PripojeniDto(lod.Id, lod.Nazev, vazba.Role, JizBylo: true), null);

        const RoleKLodi role = Kody.RoleProNoveho;
        db.VazbyKLodim.Add(new VazbaKLodi
        {
            LodId = kod.LodId,
            UzivatelId = uzivatelId,
            Role = role,
            Puvod = PuvodVazby.Kod,
            VzniklaV = ted,
        });
        kod.Pouzit++;
        await db.SaveChangesAsync(ct);

        log.LogInformation("Účet {Uzivatel} se připojil k lodi {Lod} jako {Role}",
            uzivatelId, kod.LodId, role);

        return (new PripojeniDto(lod.Id, lod.Nazev, role, JizBylo: false), null);
    }

    /// <summary>Otisk tokenu zamluvení: SHA-256, hexadecimálně.</summary>
    public static string OtiskTokenu(string token) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    /// <summary>
    /// <b>Zamluví místo v posádce</b> pro člověka bez účtu (ZAVER bod 4).
    /// <para>
    /// Chyby se rozlišují, aby člověk dostal pravdivou větu bez viny: kód
    /// vypršel, kód vyčerpal strop, kód účet nezakládá (pořadatelův), kód
    /// nikdy neplatil. Hádání brzdí limit na IP ve webu a token webu.
    /// </para>
    /// <para>
    /// Pod zámkem kódu: dva lidé s jedním papírem a stropem 1 by jinak oba
    /// viděli volné místo.
    /// </para>
    /// </summary>
    public async Task<ZamluveniVysledek> ZamluvAsync(string? zadany, CancellationToken ct)
    {
        var hledany = Kody.Uprav(zadany);
        if (hledany.Length != Kody.Delka) return new(null, "neplatny");

        var ted = cas.GetUtcNow();
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var kod = await db.PripojovaciKody.Include(k => k.Lod)
            .FirstOrDefaultAsync(k => k.Kod == hledany, ct);
        if (kod?.Lod is not { } lod) return new(null, "neplatny");
        // Kódy půjčovní lodi zneplatnila značka; nový se k ní nevystaví.
        if (lod.Pujcovni) return new(null, "neplatny");
        if (kod.PlatiDo <= ted) return new(null, "vyprsel");
        if (kod.StropUctu <= 0) return new(null, "bez-uctu");

        await db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT pg_advisory_xact_lock(71208, {kod.Id})", ct);
        var obsazeno = await Obsazeno(db, kod.Id, ted).CountAsync(ct);
        if (obsazeno >= kod.StropUctu) return new(null, "vycerpan");

        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .TrimEnd('=').Replace('+', '-').Replace('/', '_');
        var zamluveni = new ZamluveniKodu
        {
            KodId = kod.Id,
            Otisk = OtiskTokenu(token),
            Vzniklo = ted,
            PlatiDo = ted + Kody.PlatnostZamluveni,
        };
        db.ZamluveniKodu.Add(zamluveni);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        log.LogInformation("Zamluveno místo v posádce lodi {Lod}", kod.LodId);
        return new(new ZamluveniDto(token, lod.Nazev, zamluveni.PlatiDo), null);
    }

    /// <summary>
    /// Zamluvení, která drží místo ve <see cref="PripojovaciKod.StropUctu"/>:
    /// čekající (ještě neuplatněná a platná) a uplatněná <b>nově založeným
    /// účtem</b>.
    /// <para>
    /// <b>Strop počítá nové účty, ne lidi u lodi</b> (konzilium posádky,
    /// ZAVER bod 2 a „Co se zapomene" 3-ux). Kdo zamluvil místo a pak na
    /// webu zvolil „Už máš účet? Přihlas se", žádný účet nezaložil. Do
    /// 9. 12. 2026 jeho uplatnění drželo místo navždy a druhý člen posádky
    /// bez účtu dostal nepravdivé „Kód už použil někdo jiný".
    /// </para>
    /// <para>
    /// Nový je účet, který API poprvé vidělo až po zamluvení
    /// (<c>Uzivatel.ZalozenV</c> ≥ <c>Vzniklo</c>): zamluvení je první krok
    /// před založením účtu, takže dřív vzniklý účet z kódu nevznikl. Počítá
    /// se z dat, ne z příznaku, a proto to platí i pro uplatnění z doby před
    /// opravou.
    /// </para>
    /// </summary>
    internal static IQueryable<ZamluveniKodu> Obsazeno(AppDbContext db, int kodId, DateTimeOffset ted) =>
        db.ZamluveniKodu.Where(z => z.KodId == kodId
            && ((z.UplatnenoV == null && z.PlatiDo > ted)
                || (z.UplatnenoV != null
                    && db.Uzivatele.Any(u => u.Id == z.UzivatelId && u.ZalozenV >= z.Vzniklo))));

    /// <summary>
    /// Uplatní zamluvení přihlášeným účtem: připojí ho k lodi jako posádku,
    /// stejně jako kód. Zamluvení se dá uplatnit jednou.
    /// </summary>
    public async Task<(PripojeniDto? Pripojeni, string? Chyba)> PripojZamluvenimAsync(
        string token, Guid uzivatelId, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        var otisk = OtiskTokenu(token);
        var z = await db.ZamluveniKodu.Include(x => x.Kod).ThenInclude(k => k!.Lod)
            .FirstOrDefaultAsync(x => x.Otisk == otisk, ct);
        if (z?.Kod?.Lod is not { } lod) return (null, Kody.ZamluveniPropadlo);
        if (lod.Pujcovni) return (null, VazbyLodi.Pujcovni);

        // Uplatněné týmž účtem podruhé (dvakrát odeslaný návrat z přihlášení)
        // není chyba, jen „už bylo".
        if (z.UplatnenoV is not null && z.UzivatelId != uzivatelId) return (null, Kody.ZamluveniPropadlo);
        if (z.UplatnenoV is null && z.PlatiDo <= ted) return (null, Kody.ZamluveniPropadlo);

        var vazba = await db.VazbyKLodim
            .FirstOrDefaultAsync(v => v.LodId == z.Kod.LodId && v.UzivatelId == uzivatelId, ct);
        if (vazba is not null)
        {
            if (z.UplatnenoV is null)
            {
                // Místo nespotřeboval — kdo k lodi patří, nový účet nepotřeboval.
                z.PlatiDo = ted;
                await db.SaveChangesAsync(ct);
            }
            return (new PripojeniDto(lod.Id, lod.Nazev, vazba.Role, JizBylo: true), null);
        }

        const RoleKLodi role = Kody.RoleProNoveho;
        db.VazbyKLodim.Add(new VazbaKLodi
        {
            LodId = z.Kod.LodId,
            UzivatelId = uzivatelId,
            Role = role,
            Puvod = PuvodVazby.Kod,
            VzniklaV = ted,
        });
        z.UplatnenoV = ted;
        z.UzivatelId = uzivatelId;
        z.Kod.Pouzit++;
        await db.SaveChangesAsync(ct);

        log.LogInformation("Účet {Uzivatel} se připojil k lodi {Lod} zamluvením", uzivatelId, z.Kod.LodId);
        return (new PripojeniDto(lod.Id, lod.Nazev, role, JizBylo: false), null);
    }

    /// <summary>Smí účet vystavit kód k téhle lodi? Majitel a kapitán ano, posádka ne.</summary>
    public Task<bool> SmiVystavitAsync(int lodId, Guid uzivatelId, CancellationToken ct) =>
        db.VazbyKLodim.AnyAsync(
            v => v.LodId == lodId && v.UzivatelId == uzivatelId
                 && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan), ct);

    /// <summary>Kdo je k lodi připojený. Kapitán i pořadatel to musí vidět.</summary>
    public Task<List<PripojenyDto>> PripojeniAsync(int lodId, CancellationToken ct) =>
        db.VazbyKLodim
            .Where(v => v.LodId == lodId)
            .OrderBy(v => v.Role).ThenBy(v => v.VzniklaV)
            .Select(v => new PripojenyDto(
                v.Id, v.Uzivatel!.Zobrazovane, v.Role, v.Puvod, v.VzniklaV))
            .ToListAsync(ct);

    /// <summary>
    /// Odebere připojení. <b>Poslední kapitán nebo majitel se odebrat
    /// nedá</b> — loď bez někoho odpovědného by zůstala bez správce a nikdo
    /// by k ní nevystavil kód.
    /// <para>
    /// <b>Pod zámkem lodi</b>, jinak je to pravidlo jen zdání: dva souběžné
    /// požadavky si každý přečte, že ten druhý odpovědný ještě je, a projdou
    /// oba (oponentura, 5. 10. 2026).
    /// </para>
    /// <para>
    /// Odebrání jde do historie rolí. Čte ji i párování podle e-mailu: koho
    /// správce od lodi odebral, tomu ji příští přihlášení nevrátí.
    /// </para>
    /// </summary>
    public async Task<string?> OdeberAsync(
        int lodId, int vazbaId, CancellationToken ct, Guid? kdo = null)
    {
        await using var transakce = await db.Database.BeginTransactionAsync(ct);
        await VazbyLodi.ZamkniLodAsync(db, lodId, ct);

        var vazba = await db.VazbyKLodim
            .FirstOrDefaultAsync(v => v.Id == vazbaId && v.LodId == lodId, ct);
        if (vazba is null) return "Takové připojení u lodi není.";

        var jinych = await db.VazbyKLodim.CountAsync(
            v => v.LodId == lodId && v.Id != vazbaId
                 && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan), ct);

        if (Kapitanstvi.ProcNejdeOdebrat(vazba.Role, jinych) is { } chyba) return chyba;

        VazbyLodi.Zaznamenej(db, lodId, vazba.UzivatelId, vazba.Role, null, kdo, cas.GetUtcNow());
        db.VazbyKLodim.Remove(vazba);

        await db.SaveChangesAsync(ct);
        await transakce.CommitAsync(ct);
        return null;
    }
}

/// <summary>Kdo je k lodi připojený, pro kapitána i pořadatele.</summary>
public record PripojenyDto(
    int Id, string Kdo, RoleKLodi Role, PuvodVazby Puvod, DateTimeOffset VzniklaV);
