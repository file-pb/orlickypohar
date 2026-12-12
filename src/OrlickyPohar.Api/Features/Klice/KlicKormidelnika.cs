using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Klice;

/// <summary>
/// Co smí telefon s klíčem kormidelníka právě teď vydat.
/// </summary>
/// <param name="Smi">Smí vydat další QR na regatu.</param>
/// <param name="Strop">Kolik klíčů na regatu smí loď na téhle regatě mít celkem.</param>
/// <param name="Zbyva">Kolik QR ještě zbývá ze stropu (vydané klíče i nevyužitá QR se počítají).</param>
/// <param name="VydavatDo">Do kdy lze vydávat: konec klíče kormidelníka.</param>
/// <param name="Chyba">Proč vydat nejde — věta pro člověka; jinak <c>null</c>.</param>
public record StavKormidelnikaDto(bool Smi, int Strop, int Zbyva, DateTimeOffset? VydavatDo, string? Chyba);

/// <summary>QR na regatu, které vydal telefon kormidelníka, a co po něm ze stropu zbývá.</summary>
public record PozvankaKormidelnikaDto(PozvankaDto Pozvanka, int Strop, int Zbyva, DateTimeOffset VydavatDo);

/// <summary>Jméno člena posádky — nepovinné, jako u QR od stolu.</summary>
public record QrKormidelnikaVstup(string? Jmeno);

/// <summary>
/// <b>Klíč kormidelníka vydává posádce další QR na regatu</b> (konzilium
/// půjčovní lodi, ZAVER bod 2; 9-rizika, kolo 2). Je to <b>výjimka</b>
/// z pravidla „držitel klíče bez účtu vydávat nesmí“
/// (<see cref="KliceSprava.SmiVydavatAsync"/>) — jen pro klíč, který vydal
/// pořadatel nebo rozhodčí od stolu: u lodi se značkou vždycky, u lodi bez
/// značky jen na volbu „Dočasný kapitán“ (prezence, 12. 12. 2026) a jen dokud
/// vydavatel to právo má.
/// <para>
/// <b>Čtyři meze, všechny tady na serveru:</b>
/// </para>
/// <list type="number">
/// <item>jen klíč od stolu (první koleno) — klíč vydaný kormidelníkem dál nevydává;</item>
/// <item>jen klíč na tutéž regatu, <c>PlatiDo</c> se dědí;</item>
/// <item>strop počtu klíčů na účast, výchozí <see cref="Ucast.PocetOsob"/>,
///   bez něj <see cref="VychoziStrop"/>;</item>
/// <item>jen před koncem klíče kormidelníka (<c>PlatiDo</c>) a jen na regatu,
///   kterou loď jede a která není zrušená.</item>
/// </list>
/// <para>
/// Za každým takovým klíčem dál stojí účet: <c>VydalUcetId</c> je ten, kdo
/// od stolu vydal klíč kormidelníka, a <c>VydalKlicId</c> ukazuje na něj.
/// </para>
/// </summary>
public class KlicKormidelnika(AppDbContext db, TimeProvider cas, KliceSprava klice)
{
    /// <summary>
    /// Strop, když přihláška počet osob na palubě nezná. Šest: běžná
    /// kajutová loď na Orlíku nese tři až šest lidí a strop chrání proti
    /// rozdávání klíčů cizím, ne proti posádce.
    /// </summary>
    public const int VychoziStrop = 6;

    /// <summary>Stavy účasti, se kterými loď regatu jede — totéž co u QR na regatu.</summary>
    private static readonly StavUcasti[] Prihlasena =
        [StavUcasti.Prihlasena, StavUcasti.Potvrzena, StavUcasti.Pozadavek, StavUcasti.KDoplneni];

    public const string NeniKormidelnik =
        "Tenhle telefon další QR nevydává. Další QR na regatu dá pořadatel u prezence.";

    private sealed record Rozbor(StavKormidelnikaDto Stav, RegataProKlicDto? Regata);

    /// <summary>Co telefon smí — pro appku před vydáním.</summary>
    public async Task<StavKormidelnikaDto> StavAsync(KlicLodi klic, CancellationToken ct) =>
        (await RozborAsync(klic, ct)).Stav;

    private async Task<Rozbor> RozborAsync(KlicLodi klic, CancellationToken ct)
    {
        static Rozbor Ne(string chyba, int strop = 0, DateTimeOffset? doKdy = null) =>
            new(new StavKormidelnikaDto(false, strop, 0, doKdy, chyba), null);

        // Mez 1: první koleno. Příznak nese jen klíč od stolu; VydalKlicId
        // je pojistka pro případ, že by ho někdo nastavil i klíči z druhého.
        if (!klic.Kormidelnik || klic.VydalKlicId is not null) return Ne(NeniKormidelnik);

        var lod = await db.Lode.AsNoTracking().Where(l => l.Id == klic.LodId)
            .Select(l => new { l.Nazev, l.Pujcovni }).FirstOrDefaultAsync(ct);
        if (lod is null) return Ne(NeniKormidelnik);

        // Mez 2: klíč na regatu. Stálý klíč nemá co dědit.
        if (klic.ZavodId is not { } zavodId || klic.PlatiDo is not { } platiDo) return Ne(NeniKormidelnik);

        // <b>Dočasný kapitán lodi bez značky</b> (prezence, Filip 12. 12. 2026):
        // příznak tu vzniká jen volbou od stolu, a ten, kdo klíč vydal, musí
        // být pořád pořadatelem té regaty, rozhodčím ročníku nebo správcem.
        // Bez toho by stačil příznak — u půjčovní lodi ho kryje značka.
        if (!lod.Pujcovni && !await VydalPoradatelAsync(db, klic.VydalUcetId, zavodId, ct))
            return Ne(NeniKormidelnik);

        // Mez 4: jen do konce klíče kormidelníka a jen nezrušený klíč.
        var ted = cas.GetUtcNow();
        if (klic.OdebranV is not null || ted >= platiDo)
            return Ne($"QR na regatu pro loď {lod.Nazev} šlo vydávat do konce regaty.", doKdy: platiDo);

        var ucast = await db.Ucasti.AsNoTracking()
            .Where(u => u.ZavodId == zavodId && u.Prihlaska!.LodId == klic.LodId
                && Prihlasena.Contains(u.Stav) && u.Zavod!.Stav != StavZavodu.Zruseny)
            .Select(u => new
            {
                u.PocetOsob, u.Zavod!.Nazev, u.Zavod.Datum, u.Zavod.DatumKonce,
            })
            .FirstOrDefaultAsync(ct);
        if (ucast is null)
            return Ne($"Loď {lod.Nazev} na regatu zapsaná není, nebo je regata zrušená.", doKdy: platiDo);

        // Mez 3: strop. Počítá se všechno, co na téhle regatě za loď posílá
        // nebo posílat může: klíče na regatu (i od stolu) a nevyužitá QR.
        var strop = ucast.PocetOsob ?? VychoziStrop;
        var klicu = await db.Klice.CountAsync(
            k => k.LodId == klic.LodId && k.ZavodId == zavodId && k.OdebranV == null, ct);
        var cekajicich = await db.Pozvanky.CountAsync(
            p => p.LodId == klic.LodId && p.ZavodId == zavodId && p.UplatnenaV == null && p.PlatiDo > ted, ct);
        var zbyva = Math.Max(0, strop - klicu - cekajicich);
        if (zbyva == 0)
            return new(new StavKormidelnikaDto(false, strop, 0, platiDo,
                $"QR na regatu pro loď {lod.Nazev} jsou vydaná všechna: {strop}. Další dá pořadatel u prezence."), null);

        return new(new StavKormidelnikaDto(true, strop, zbyva, platiDo, null),
            new RegataProKlicDto(zavodId, ucast.Nazev, ucast.Datum, ucast.DatumKonce));
    }

    /// <summary>
    /// Je účet pořadatelem regaty, rozhodčím jejího ročníku, nebo správcem?
    /// Táž dvojice jako u QR od stolu (<c>KliceEndpoints.SmiNaRegateAsync</c>),
    /// jen podle účtu, ne podle přihlášeného — ptá se telefon bez účtu.
    /// </summary>
    public static async Task<bool> VydalPoradatelAsync(
        AppDbContext db, Guid ucet, int zavodId, CancellationToken ct)
    {
        var serieId = await db.Zavody.Where(z => z.Id == zavodId).Select(z => z.SerieId).FirstOrDefaultAsync(ct);
        var prava = await db.Opravneni.AsNoTracking()
            .Where(o => o.UzivatelId == ucet)
            .Select(o => new Identita.UdeleneRole(o.Role, o.SerieId, o.ZavodId))
            .ToListAsync(ct);
        return Identita.Prava.Smi(prava, new Identita.Pozadavek(Identita.Role.Organizator, serieId, zavodId))
            || Identita.Prava.Smi(prava, new Identita.Pozadavek(Identita.Role.Rozhodci, serieId));
    }

    /// <summary>
    /// Vydá další QR na regatu. Vrací pozvánku, nebo stav s větou, proč ne.
    /// <para>
    /// <b>Pod zámkem lodi</b>: dva telefony posádky by si jinak oba přečetly
    /// „zbývá 1“ a strop by se přetáhl.
    /// </para>
    /// </summary>
    public async Task<(PozvankaKormidelnikaDto? Pozvanka, StavKormidelnikaDto Stav)> VydejAsync(
        KlicLodi klic, string? jmeno, CancellationToken ct)
    {
        await using var transakce = await db.Database.BeginTransactionAsync(ct);
        await VazbyLodi.ZamkniLodAsync(db, klic.LodId, ct);

        var rozbor = await RozborAsync(klic, ct);
        if (!rozbor.Stav.Smi || rozbor.Regata is null) return (null, rozbor.Stav);

        var pozvanka = await klice.PozviAsync(klic.LodId, klic.VydalUcetId, jmeno, ct, rozbor.Regata, odKlice: klic);
        await transakce.CommitAsync(ct);

        var zbyva = rozbor.Stav.Zbyva - 1;
        return (new PozvankaKormidelnikaDto(pozvanka, rozbor.Stav.Strop, zbyva, rozbor.Stav.VydavatDo!.Value),
            rozbor.Stav with { Zbyva = zbyva, Smi = zbyva > 0 });
    }
}
