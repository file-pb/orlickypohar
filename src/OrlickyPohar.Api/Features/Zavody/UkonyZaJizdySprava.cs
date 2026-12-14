using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Spolecne;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Co komise vyhlásila za jízdy, jak to jde ven.</summary>
public record UkonDto(
    int Id,
    DruhUkonu Druh,
    string Vlajka,
    /// <summary>
    /// Prvek trati. <b>Nula u pokynu</b>, který se značky netýká — ne
    /// <c>null</c>, protože telefony se starou appkou čtou číslo a změna
    /// typu by nebyla aditivní (AGENTS.md, *Změny veřejného API*).
    /// </summary>
    int PrvekId,
    /// <summary>Kolikátý prvek trati to je — tím se o značce mluví na vodě.</summary>
    int PrvekPoradi,
    Boje.TypPrvku PrvekTyp,
    int? Kurz,
    ZmenaDelky Delka,
    double? NahradniSirka,
    double? NahradniDelka,
    string? Poznamka,
    DateTimeOffset VyhlasenoV,
    /// <summary>Na jak dlouho platí pokyn; u ostatních druhů rozjížďka.</summary>
    RozsahPokynu Rozsah = RozsahPokynu.Rozjizdka);

/// <summary>
/// Pokyn komise tak, jak ho čte tabule a správa: co platí teď, bez
/// přihlášení. Jméno je jiné než <see cref="PokynDto"/> posádky, protože
/// schémata OpenAPI žijí v jednom jmenném prostoru.
/// </summary>
public record PokynKomiseDto(
    int Id,
    /// <summary>Rozjížďka, ve které ho komise vyhlásila.</summary>
    int Rozjizdka,
    string Text,
    /// <summary><c>Y</c>, nese-li se vlajkou Y (vesty); jinak prázdné.</summary>
    string? Vlajka,
    bool NaCelyDen,
    DateTimeOffset VyhlasenoV);

/// <summary>Co se vyhlašuje. Co z polí platí, rozhoduje <see cref="Druh"/>.</summary>
public record UkonVstup(
    DruhUkonu Druh,
    // U pokynu se neposílá — pokyn se značky netýká.
    int? Prvek,
    int? Kurz = null,
    ZmenaDelky Delka = ZmenaDelky.Beze,
    double? NahradniSirka = null,
    double? NahradniDelka = null,
    string? Poznamka = null,
    // Kdy komise úkon vyhlásila, podle hodin telefonu. Bez signálu ho
    // appka podrží; serverový čas zápisu by byl čas, kdy telefon chytil
    // síť. Mimo okno v `CasKlienta` se nepřijme a platí server.
    DateTimeOffset? VyhlasenoV = null,
    /// <summary>Jen u pokynu: platí pro rozjížďku, nebo pro celý den.</summary>
    RozsahPokynu Rozsah = RozsahPokynu.Rozjizdka,
    /// <summary>Jen u pokynu: nese se vlajkou Y (vesty).</summary>
    bool VlajkaY = false);

/// <summary>
/// Úkony komise za jízdy — změna úseku (ZPJ 33) a chybějící značka (34).
/// <para>
/// <b>Stejná mez jako u zkrácení dráhy:</b> jen rozhodčí a jen u rozjížďky,
/// která se jede. Před startem se staví rovnou jiná trať, po dojetí se už
/// nemění, kudy se jelo.
/// </para>
/// <para>
/// <b>Pokyn komise je výjimka</b> (DR10, Filip 14. 12. 2026): netýká se
/// značky, a vesty pod Y se hlásí na břehu, ne až na vodě. Jde proto
/// vyhlásit i u rozjížďky, která se teprve pojede — ale jen v den regaty.
/// </para>
/// </summary>
public class UkonyZaJizdySprava(AppDbContext db, TimeProvider cas)
{
    /// <summary>
    /// Pokyny komise, které platí teď — pro tabuli a správu (R41, druhá
    /// část: web a tabule).
    /// <para>
    /// <b>Platí jen dnešní</b> (pražský den). Pokyn na celý den platí do
    /// půlnoci. Pokyn na rozjížďku platí, dokud nevystartovala rozjížďka
    /// s vyšším číslem — pak je jeho rozjížďka minulostí a na tabuli by
    /// mátl. Pokyn se neodvolává (je to doklad), takže jiná mez než čas
    /// a pořadí rozjížděk není.
    /// </para>
    /// </summary>
    public async Task<List<PokynKomiseDto>> PlatnePokynyAsync(int zavodId, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        var dnes = Praha.Den(ted);
        var od = Praha.Pulnoc(dnes);
        var radky = await db.UkonyZaJizdy
            .Where(u => u.Druh == DruhUkonu.Pokyn && u.Rozjizdka!.ZavodId == zavodId
                        && u.VyhlasenoV >= od)
            .OrderByDescending(u => u.VyhlasenoV).ThenByDescending(u => u.Id)
            .Select(u => new
            {
                u.Id, u.Rozjizdka!.Cislo, u.Poznamka, u.VlajkaY, u.Rozsah, u.VyhlasenoV,
            })
            .ToListAsync(ct);
        if (radky.Count == 0) return [];

        // Nejvyšší rozjížďka dne, která už vystartovala: pokyn na starší
        // rozjížďku po jejím startu neplatí.
        var odstartovana = await db.Rozjizdky
            .Where(r => r.ZavodId == zavodId && r.StartV >= od && r.StartV <= ted)
            .MaxAsync(r => (int?)r.Cislo, ct) ?? 0;

        return radky
            .Where(u => Praha.Den(u.VyhlasenoV) == dnes)
            .Where(u => u.Rozsah == RozsahPokynu.Den || u.Cislo >= odstartovana)
            .Select(u => new PokynKomiseDto(
                u.Id, u.Cislo, ZavodnikSprava.VetaPokynu(DruhUkonu.Pokyn, u.Poznamka),
                u.VlajkaY ? "Y" : null, u.Rozsah == RozsahPokynu.Den, u.VyhlasenoV))
            .ToList();
    }

    /// <summary>Co platí pro rozjížďku, v pořadí vyhlášení.</summary>
    public async Task<List<UkonDto>> SeznamAsync(int zavodId, int cislo, CancellationToken ct) =>
        await db.UkonyZaJizdy
            .Where(u => u.Rozjizdka!.ZavodId == zavodId && u.Rozjizdka.Cislo == cislo)
            .OrderBy(u => u.VyhlasenoV).ThenBy(u => u.Id)
            .Select(u => new
            {
                u.Id, u.Druh, u.VlajkaY, u.PrvekId,
                Poradi = (int?)u.Prvek!.Poradi, Typ = (Boje.TypPrvku?)u.Prvek.Typ,
                u.Kurz, u.Delka, u.NahradniSirka, u.NahradniDelka,
                u.Poznamka, u.VyhlasenoV, u.Rozsah,
            })
            .ToListAsync(ct) is var radky
            ? radky.Select(u => new UkonDto(
                u.Id, u.Druh, new UkonZaJizdy { Druh = u.Druh, VlajkaY = u.VlajkaY }.Vlajka,
                u.PrvekId ?? 0, u.Poradi ?? 0, u.Typ ?? default,
                u.Kurz, u.Delka, u.NahradniSirka, u.NahradniDelka,
                u.Poznamka, u.VyhlasenoV, u.Rozsah)).ToList()
            : [];

    /// <summary>Vyhlásí úkon. Vrací chybu pro člověka, nebo <c>null</c>.</summary>
    public async Task<string?> VyhlasAsync(
        int zavodId, int cislo, UkonVstup vstup, Guid kdo, CancellationToken ct)
    {
        var rozjizdka = await db.Rozjizdky
            .FirstOrDefaultAsync(r => r.ZavodId == zavodId && r.Cislo == cislo, ct);
        if (rozjizdka is null) return "Taková rozjížďka u téhle regaty není.";

        if (vstup.Druh == DruhUkonu.Pokyn)
            return await ProcNejdePokynAsync(zavodId, rozjizdka, ct)
                ?? await VyhlasPokynAsync(rozjizdka, vstup, kdo, ct);

        if (rozjizdka.Stav != StavRozjizdky.Probiha)
            return rozjizdka.Stav == StavRozjizdky.Dokoncena
                ? "Rozjížďka je dojetá. Co se za jízdy vyhlásilo, se zpětně nedoplňuje."
                : "Rozjížďka se nejede. Dokud se nevyjelo, stav rovnou jinou trať.";

        // Prvek musí být z trati téhle rozjížďky — jinak by úkon ukazoval na
        // značku, kterou pole nepluje.
        var prvekSedi = vstup.Prvek is { } prvekId && await db.PrvkyTrati
            .AnyAsync(p => p.Id == prvekId && p.Trat!.RozjizdkaId == rozjizdka.Id
                           && p.Trat.ZavodId == zavodId, ct);
        if (!prvekSedi) return "Takový prvek na trati téhle rozjížďky není.";

        if (vstup.Druh == DruhUkonu.ZmenaUseku && vstup.Kurz is null
            && vstup.Delka == ZmenaDelky.Beze)
        {
            // Vlajka C beze změny směru i délky nenese žádnou informaci —
            // a posádky by hledaly, co se vlastně změnilo.
            return "Změna úseku musí říct kurz, délku, nebo obojí.";
        }

        if (vstup.Kurz is { } kurz && (kurz < 0 || kurz > 359))
            return "Kurz je ve stupních, tedy 0 až 359.";

        var ted = cas.GetUtcNow();
        var (vyhlaseno, posun) = Spolecne.CasKlienta.Kdy(vstup.VyhlasenoV, ted);

        db.UkonyZaJizdy.Add(new UkonZaJizdy
        {
            RozjizdkaId = rozjizdka.Id,
            Druh = vstup.Druh,
            PrvekId = vstup.Prvek,
            Rozsah = RozsahPokynu.Rozjizdka,
            // U chybějící značky se kurz ani délka nevyhlašují; kdyby je
            // klient poslal, zahodí se tady, ne až v zobrazení.
            Kurz = vstup.Druh == DruhUkonu.ZmenaUseku ? vstup.Kurz : null,
            Delka = vstup.Druh == DruhUkonu.ZmenaUseku ? vstup.Delka : ZmenaDelky.Beze,
            NahradniSirka = vstup.Druh == DruhUkonu.ChybejiciZnacka ? vstup.NahradniSirka : null,
            NahradniDelka = vstup.Druh == DruhUkonu.ChybejiciZnacka ? vstup.NahradniDelka : null,
            Poznamka = string.IsNullOrWhiteSpace(vstup.Poznamka) ? null : vstup.Poznamka.Trim(),
            VyhlasenoV = vyhlaseno,
            ZapsanoV = ted,
            PosunCasu = posun,
            VyhlasilId = kdo,
        });
        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>Nejdelší text pokynu — vejde se na displej telefonu na lodi.</summary>
    public const int PokynMax = 200;

    /// <summary>
    /// Text pokynu, nebo proč nejde. Pokyn bez textu nese jen vlajka Y —
    /// a ta má větu danou pravidlem, takže ji server doplní sám.
    /// </summary>
    public static (string? Text, string? Chyba) TextPokynu(string? poznamka, bool vlajkaY)
    {
        var text = string.IsNullOrWhiteSpace(poznamka) ? null : poznamka.Trim();
        if (text is null)
            return vlajkaY
                ? ("Vlajka Y: záchranné vesty na sebe.", null)
                : (null, "Napiš, co pokyn přikazuje nebo zakazuje.");
        return text.Length > PokynMax
            ? (null, $"Pokyn je delší než {PokynMax} znaků — na displeji lodi by se nevešel.")
            : (text, null);
    }

    /// <summary>
    /// Kdy jde pokyn komise vyhlásit (DR10): u rozjížďky, která se jede,
    /// vždycky; u té, která se teprve pojede, v den regaty — ráno před
    /// první rozjížďkou, během procedury i mezi rozjížďkami. Pokyn
    /// <b>na rozjížďku</b> platí pro tu, ke které se vyhlásí, tedy pro
    /// tu, která se startuje jako další.
    /// <para>
    /// Dojetá a zrušená rozjížďka pokyn nepřijme: na dojetou se zpětně nic
    /// nedoplňuje a pokyn na další patří k další.
    /// </para>
    /// </summary>
    private async Task<string?> ProcNejdePokynAsync(int zavodId, Rozjizdka rozjizdka, CancellationToken ct)
    {
        if (rozjizdka.Stav == StavRozjizdky.Probiha) return null;
        if (rozjizdka.Stav != StavRozjizdky.Planovana)
            return rozjizdka.Stav == StavRozjizdky.Dokoncena
                ? "Rozjížďka je dojetá. Pokyn vyhlas k té, která se pojede jako další."
                : "Rozjížďka je zrušená. Pokyn vyhlas k té, která se pojede jako další.";

        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        return KonecDne.JeDenRegaty(zavod.Datum, zavod.DatumKonce, cas.GetUtcNow(), oknoBezi: false)
            ? null
            : "Pokyn před startem jde vyhlásit jen v den regaty.";
    }

    private async Task<string?> VyhlasPokynAsync(
        Rozjizdka rozjizdka, UkonVstup vstup, Guid kdo, CancellationToken ct)
    {
        var (text, chyba) = TextPokynu(vstup.Poznamka, vstup.VlajkaY);
        if (chyba is not null) return chyba;

        var ted = cas.GetUtcNow();
        var (vyhlaseno, posun) = Spolecne.CasKlienta.Kdy(vstup.VyhlasenoV, ted);
        db.UkonyZaJizdy.Add(new UkonZaJizdy
        {
            RozjizdkaId = rozjizdka.Id,
            Druh = DruhUkonu.Pokyn,
            PrvekId = null,
            Rozsah = vstup.Rozsah,
            VlajkaY = vstup.VlajkaY,
            Poznamka = text,
            VyhlasenoV = vyhlaseno,
            ZapsanoV = ted,
            PosunCasu = posun,
            VyhlasilId = kdo,
        });
        // Pokyn komise pushem lodím na regatě (Filip 11. 12. 2026).
        await new Upozorneni.UpozorneniSprava(db, cas).ZaradRegateAsync(
            rozjizdka.ZavodId, Upozorneni.Zpravy.Pokyn(rozjizdka.Cislo, vstup.Rozsah, text!), ct, spesne: true);
        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// Odvolá vyhlášený úkon. Jde to, jen dokud se rozjížďka jede — pokyn
    /// vyhlášený před startem (DR10) i dokud se teprve pojede.
    /// </summary>
    public async Task<string?> OdvolejAsync(int zavodId, int cislo, int ukonId, CancellationToken ct)
    {
        var ukon = await db.UkonyZaJizdy
            .Include(u => u.Rozjizdka)
            .FirstOrDefaultAsync(u => u.Id == ukonId
                                      && u.Rozjizdka!.ZavodId == zavodId
                                      && u.Rozjizdka.Cislo == cislo, ct);
        if (ukon is null) return "Takový úkon u téhle rozjížďky není.";
        var jdeOdvolat = ukon.Rozjizdka!.Stav == StavRozjizdky.Probiha
            || (ukon.Druh == DruhUkonu.Pokyn && ukon.Rozjizdka.Stav == StavRozjizdky.Planovana);
        if (!jdeOdvolat)
            return "Rozjížďka se nejede. Co viselo na stěžni, se zpětně nemaže.";

        db.UkonyZaJizdy.Remove(ukon);
        await db.SaveChangesAsync(ct);
        return null;
    }
}
