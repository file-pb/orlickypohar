using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Appka;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Features.Klice;

/// <summary>Pozvánka tak, jak ji dostane kapitán — <b>s čitelným kódem, jednou</b>.</summary>
/// <param name="Kod">Dlouhé tajemství do QR.</param>
/// <param name="KratkyKod">
/// Šest znaků k opsání pod QR, v abecedě kódu do posádky. Uplatní pozvánku
/// stejně jako <paramref name="Kod"/>; platí stejně dlouho a jednou.
/// </param>
/// <param name="Regata">
/// U QR na regatu její název, jinak <c>null</c>. Kvůli pruhu pod QR:
/// „Na regatu X za loď B · pro 1 telefon · do ne 13. 12.".
/// </param>
/// <param name="RegataDo">Poslední den regaty; pruh pod QR píše „do …".</param>
/// <param name="Kormidelnik">
/// QR dá <b>klíč kormidelníka</b> (konzilium půjčovní lodi, bod 2): jeho
/// telefon smí posádce vydat další QR na regatu.
/// </param>
public record PozvankaDto(
    int Id, string Kod, string? Jmeno, DateTimeOffset PlatiDo, string KratkyKod,
    int? ZavodId = null, string? Regata = null, DateOnly? RegataOd = null, DateOnly? RegataDo = null,
    bool Kormidelnik = false);

/// <summary>Klíč, jak ho vidí kapitán ve výpisu. Bez tajemství.</summary>
/// <param name="Regata">U klíče na regatu její název; stálý klíč <c>null</c>.</param>
/// <param name="PlatiDo">Do kdy klíč na regatu platí; stálý klíč <c>null</c>.</param>
public record KlicDto(
    int Id,
    string? Jmeno,
    DateTimeOffset VydanV,
    DateTimeOffset? PosledniPouzitiV,
    bool Sleduje,
    bool Odebran,
    int? ZavodId = null,
    string? Regata = null,
    DateTimeOffset? PlatiDo = null,
    int? BaterieProcent = null,
    string? Platforma = null,
    bool Kormidelnik = false);

/// <summary>Klíče jedné lodi, jak je vidí pořadatel regaty.</summary>
public record KliceLodiDto(int LodId, string Lod, string? CisloPlachty, List<KlicDto> Klice);

/// <summary>Co appka dostane po uplatnění pozvánky.</summary>
/// <param name="CisloPlachty">Číslo plachty lodi, ať appka nemusí ukazovat jen jméno.</param>
/// <param name="ZavodId">U klíče na regatu regata; stálý klíč <c>null</c>.</param>
/// <param name="PlatiOd">
/// Od kdy klíč na regatu platí. Do té doby telefon dál posílá za stálý
/// klíč a karta závodníka píše „Od so 13. 12. za loď B".
/// </param>
/// <param name="PlatiDo">Do kdy platí; pak se telefon sám vrátí ke stálému klíči.</param>
/// <param name="Pujcovni">
/// Loď nese značku půjčovní lodi (konzilium půjčovní lodi, bod 9). Appka
/// podle ní po konci regaty neztratí loď potichu: řekne, že QR na regatu
/// skončilo s regatou a kde vzít nové.
/// </param>
/// <param name="Kormidelnik">
/// Klíč kormidelníka (bod 2): telefon smí vydávat další QR na regatu,
/// kolik a do kdy řekne <c>GET /klice/qr-na-regatu</c>.
/// </param>
/// <param name="SerieSlug">U klíče na regatu ročník — pro odkaz na výsledky.</param>
/// <param name="ZavodSlug">U klíče na regatu regata — pro odkaz na výsledky.</param>
public record UplatneniDto(
    string Klic, int LodId, string LodNazev, string? Jmeno, string? CisloPlachty,
    int? ZavodId = null, string? Regata = null, DateTimeOffset? PlatiOd = null, DateTimeOffset? PlatiDo = null,
    DateOnly? RegataDo = null, bool Pujcovni = false, bool Kormidelnik = false,
    string? SerieSlug = null, string? ZavodSlug = null);

/// <summary>
/// Náhled pozvánky: za jakou loď by telefon posílal. <b>Nic nespotřebuje.</b>
/// Appka podle něj před přepsáním stálého klíče napíše „Posílat za loď B?“.
/// </summary>
public record NahledPozvankyDto(
    int LodId, string LodNazev, string? CisloPlachty, string? Jmeno, DateTimeOffset PlatiDo,
    int? ZavodId = null, string? Regata = null, DateOnly? RegataOd = null, DateOnly? RegataDo = null);

/// <summary>
/// Regata, na kterou smí kapitán lodi dát QR na regatu: loď je na ni
/// přihlášená a ještě neskončila.
/// </summary>
/// <param name="Clenove">
/// Kdo jede s lodí na tuhle regatu jménem — skupina „Na regatu X“ v seznamu
/// kapitána (ergonomie posádek, bod 6). Stálá posádka tu není.
/// </param>
public record RegataProKlicDto(
    int ZavodId, string Nazev, DateOnly Datum, DateOnly? DatumKonce, IReadOnlyList<string>? Clenove = null);

/// <summary>Proč QR na regatu vystavit nejde. <c>Chyba</c> je věta pro člověka.</summary>
public record KlicNaRegatuChybaDto(string Chyba);

/// <summary>
/// Proč pozvánka neprošla. <c>Duvod</c>: <c>pouzita</c> (vyměnil ji už jiný
/// telefon), <c>vyprsela</c>, <c>neplatna</c> (taková neexistuje), u 429
/// <c>limit</c>. <c>Chyba</c> je věta pro člověka.
/// </summary>
public record NeplatnaPozvankaDto(string Chyba, string Duvod);

/// <summary>Důvody, proč pozvánka neprošla — hodnoty <see cref="NeplatnaPozvankaDto.Duvod"/>.</summary>
public static class DuvodPozvanky
{
    public const string Pouzita = "pouzita";
    public const string Vyprsela = "vyprsela";
    public const string Neplatna = "neplatna";
    public const string Limit = "limit";
    /// <summary>
    /// QR na regatu naskenoval telefon kapitána jiné lodi téže regaty — na
    /// regatě jedna role (Filip, 9. 12. 2026).
    /// </summary>
    public const string KapitanJinde = "kapitan-jinde";

    public static NeplatnaPozvankaDto Dto(string duvod) => new(duvod switch
    {
        Pouzita => "Tuhle pozvánku už použil jiný telefon. Řekni si kapitánovi o novou.",
        Vyprsela => "Pozvánka vypršela, platí 48 hodin. Řekni si kapitánovi o novou.",
        Limit => "Moc pokusů o kód. Zkus to za hodinu, nebo naskenuj QR.",
        KapitanJinde => "Na tuhle regatu jedeš jako kapitán své lodi. Do posádky jiné lodi tě přidat nejde. Když máš jet tady, domluv se s rozhodčím.",
        _ => "Takovou pozvánku neznáme. Zkontroluj kód, má šest znaků.",
    }, duvod);
}

/// <summary>
/// Vydávání a rušení mobilních klíčů k lodi.
/// <para>
/// <b>Tajemství se ukládá jen jako otisk.</b> Klíč i kód z QR existují
/// v čitelné podobě jedinou chvíli — když odcházejí ven. Kdyby se databáze
/// dostala do cizích rukou, nikdo s ní polohy neposílá.
/// </para>
/// </summary>
public class KliceSprava(AppDbContext db, TimeProvider cas)
{
    /// <summary>
    /// Jak dlouho se dá pozvánka uplatnit. Je na rozpravu, ne na sezónu —
    /// nevyužitá nesmí ležet jako trvalý vstup do lodi.
    /// </summary>
    public static readonly TimeSpan PlatnostPozvanky = TimeSpan.FromHours(48);

    /// <summary>
    /// <b>Klíč na regatu zaniká v poledne dne po regatě.</b> Ne o půlnoci:
    /// dvacetičtyřhodinovka končí ráno (okno může trvat až
    /// <see cref="Okna.OknoRegaty.NejvicHodin"/> hodin) a telefon, který by
    /// se o půlnoci vrátil ke stálému klíči, by zbytek trasy poslal za
    /// cizí loď. Mimo okno se stejně nic nezaznamenává.
    /// </summary>
    public static DateTimeOffset KonecKliceNaRegatu(DateOnly posledniDen)
    {
        var poledne = posledniDen.AddDays(1).ToDateTime(new TimeOnly(12, 0));
        // V UTC: Npgsql jiný posun do `timestamptz` nezapíše (AGENTS.md, pasti).
        return new DateTimeOffset(poledne, Praha.Zona.GetUtcOffset(poledne)).ToUniversalTime();
    }

    /// <summary>
    /// Klíč na regatu platí od pražské půlnoci prvního dne. QR vydaný večer
    /// předem tak telefon nepřepne hned: do rána posílá za stálý klíč.
    /// </summary>
    public static DateTimeOffset ZacatekKliceNaRegatu(DateOnly prvniDen)
    {
        var pulnoc = prvniDen.ToDateTime(TimeOnly.MinValue);
        return new DateTimeOffset(pulnoc, Praha.Zona.GetUtcOffset(pulnoc)).ToUniversalTime();
    }

    /// <summary>
    /// Stavy účasti, se kterými se dá dát QR na regatu: loď je přihlášená,
    /// i když ji pořadatel ještě nepřijal. Kapitán shání posádku předem.
    /// </summary>
    private static readonly StavUcasti[] PrihlasenaNaRegatu =
        [StavUcasti.Prihlasena, StavUcasti.Potvrzena, StavUcasti.Pozadavek, StavUcasti.KDoplneni];

    /// <summary>
    /// Regaty, na které smí kapitán lodi dát QR na regatu: loď je na ně
    /// přihlášená, nejsou zrušené a ještě neskončily (pražský den).
    /// </summary>
    public async Task<List<RegataProKlicDto>> RegatyProKlicAsync(int lodId, CancellationToken ct)
    {
        var dnes = Praha.Den(cas.GetUtcNow());
        var ucasti = await db.Ucasti
            .Where(u => u.Prihlaska!.LodId == lodId
                && PrihlasenaNaRegatu.Contains(u.Stav)
                && u.Zavod!.Stav != StavZavodu.Zruseny
                && (u.Zavod.DatumKonce ?? u.Zavod.Datum) >= dnes)
            .OrderBy(u => u.Zavod!.Datum)
            .Select(u => new
            {
                u.ZavodId, u.Zavod!.Nazev, u.Zavod.Datum, u.Zavod.DatumKonce,
                Clenove = u.Clenove.OrderBy(c => c.ZapsanoV).Select(c => c.Jmeno).ToList(),
            })
            .ToListAsync(ct);
        return
        [
            .. ucasti.DistinctBy(u => u.ZavodId)
                .Select(u => new RegataProKlicDto(u.ZavodId, u.Nazev, u.Datum, u.DatumKonce, u.Clenove)),
        ];
    }

    /// <summary>
    /// Kdo smí vydávat klíče k lodi — majitel nebo kapitán. Je to tentýž
    /// okruh jako u kódů připojení, a schválně: klíč je jen jiná podoba
    /// téhož rozhodnutí, totiž koho k lodi pustit.
    /// </summary>
    /// <summary>
    /// Kdo smí vydat klíč dalšímu telefonu — <b>i posádka</b> (Filip,
    /// 23. 10. 2026). Kapitán nemusí být u každého párování; kdo pozvánku
    /// vystavil, se ukládá do <c>VydalUcetId</c>, takže stopa zůstane.
    /// <para>
    /// Platí jen pro členy posádky <b>s účtem</b>. Držitel klíče bez účtu
    /// vydávat nesmí: klíč by uměl vyrobit klíč, ten zase další, a za
    /// žádným by nestál účet, který to má na svědomí.
    /// </para>
    /// </summary>
    public Task<bool> SmiVydavatAsync(int lodId, Guid uzivatelId, CancellationToken ct) =>
        db.VazbyKLodim.AnyAsync(
            v => v.LodId == lodId && v.UzivatelId == uzivatelId
                 && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan
                     || v.Role == RoleKLodi.Posadka)
                 // <b>Telefony až po schválení</b> (konzilium vstup kapitána,
                 // ZAVER body 12 a 14): loď, kterou rozhodčí do poháru ještě
                 // nepřijal — čeká, je vrácená, nebo odmítnutá — polohu
                 // neposílá, a to za nikoho z posádky. Loď, která v poháru
                 // jednou byla (i pozastavená), páruje dál.
                 && !(db.Prihlasky.Any(p => p.LodId == lodId)
                      && !db.Prihlasky.Any(p => p.LodId == lodId
                          && (p.Stav == Serial.StavPrihlasky.Schvalena
                              || p.Stav == Serial.StavPrihlasky.Deaktivovana))), ct);

    /// <summary>
    /// Kdo smí cizím klíčem hýbat — vypnout sledování nebo ho odebrat.
    /// <b>Jen majitel a kapitán</b>, protože odebrat klíč je zásah do cizího
    /// telefonu a odpovídá za posádku kapitán. Vydat klíč smí víc lidí než
    /// ho vzít.
    /// </summary>
    public Task<bool> SmiSpravovatAsync(int lodId, Guid uzivatelId, CancellationToken ct) =>
        db.VazbyKLodim.AnyAsync(
            v => v.LodId == lodId && v.UzivatelId == uzivatelId
                 && (v.Role == RoleKLodi.Majitel || v.Role == RoleKLodi.Kapitan), ct);

    /// <summary>Proč k půjčovní lodi nejde stálý klíč (konzilium půjčovní lodi, bod 1).</summary>
    public const string PujcovniBezStalehoKlice =
        "Půjčovní loď stálé klíče nemá. Posádka dostane QR na regatu.";

    /// <summary>Je loď půjčovní?</summary>
    public Task<bool> PujcovniAsync(int lodId, CancellationToken ct) =>
        db.Lode.AnyAsync(l => l.Id == lodId && l.Pujcovni, ct);

    /// <summary>Kolikrát zkusit nový krátký kód, když se srazí s existujícím.</summary>
    private const int PokusuOKratkyKod = 5;

    /// <summary>
    /// Vytvoří pozvánku pro jednoho člena posádky. Dlouhý i krátký kód vrátí
    /// jednou.
    /// <para>
    /// Krátký kód se nesmí srazit s jiným: hlídá to unikátní index nad
    /// otiskem. Kolize je při 10⁹ možnostech vzácná, takže se nejdřív
    /// zeptá databáze a souběh, který by ji přesto trefil, zachytí index
    /// a vystavení to zkusí znovu s jiným kódem.
    /// </para>
    /// </summary>
    /// <param name="kormidelnik">Pozvánka dá klíč kormidelníka — jen od stolu k půjčovní lodi.</param>
    /// <param name="odKlice">
    /// Klíč kormidelníka, který pozvánku vydává. Pozvánka pak nese jeho
    /// vydavatele a nepřežije jeho <see cref="KlicLodi.PlatiDo"/>.
    /// </param>
    public async Task<PozvankaDto> PozviAsync(
        int lodId, Guid kdo, string? jmeno, CancellationToken ct, RegataProKlicDto? regata = null,
        bool kormidelnik = false, KlicLodi? odKlice = null)
    {
        // Endpoint to odmítne větou; tady je to pojistka pro další volající.
        if (regata is null && await PujcovniAsync(lodId, ct))
            throw new InvalidOperationException(PujcovniBezStalehoKlice);

        for (var pokus = 1; ; pokus++)
        {
            var kod = Tajemstvi();
            var kratky = Kody.Novy();
            var otiskKratky = Otisk(kratky);
            if (await db.Pozvanky.AnyAsync(p => p.OtiskKratky == otiskKratky, ct))
            {
                if (pokus >= PokusuOKratkyKod)
                    throw new InvalidOperationException("Krátký kód pozvánky se opakovaně srazil s existujícím.");
                continue;
            }

            var ted = cas.GetUtcNow();
            var platiDo = ted + PlatnostPozvanky;
            // Pozvánka na regatu nesmí přežít regatu samu.
            if (regata is not null)
            {
                var konec = KonecKliceNaRegatu(regata.DatumKonce ?? regata.Datum);
                if (konec < platiDo) platiDo = konec;
            }
            if (odKlice?.PlatiDo is { } doKormidelnika && doKormidelnika < platiDo) platiDo = doKormidelnika;
            var p = new PozvankaKlice
            {
                LodId = lodId,
                Otisk = Otisk(kod),
                OtiskKratky = otiskKratky,
                Jmeno = string.IsNullOrWhiteSpace(jmeno) ? null : jmeno.Trim(),
                ZavodId = regata?.ZavodId,
                VydalUcetId = odKlice?.VydalUcetId ?? kdo,
                VydanaV = ted,
                PlatiDo = platiDo,
                // Klíč vydaný kormidelníkem příznak nedostane nikdy (mez 1).
                Kormidelnik = kormidelnik && odKlice is null,
                VydalKlicId = odKlice?.Id,
            };
            db.Pozvanky.Add(p);
            try
            {
                await db.SaveChangesAsync(ct);
                return new PozvankaDto(
                    p.Id, kod, p.Jmeno, p.PlatiDo, kratky,
                    regata?.ZavodId, regata?.Nazev, regata?.Datum, regata is null ? null : regata.DatumKonce ?? regata.Datum,
                    p.Kormidelnik);
            }
            catch (DbUpdateException e) when (pokus < PokusuOKratkyKod
                && e.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation })
            {
                db.Entry(p).State = EntityState.Detached;
            }
        }
    }

    /// <summary>
    /// Je zadaný řetězec krátký kód, a ne dlouhé tajemství z QR? Dlouhé má
    /// 43 znaků; krátký šest a lidé do opisu přidávají mezery a pomlčky.
    /// </summary>
    public static bool JeKratkyKod(string? kod) => (kod ?? "").Trim().Length <= 12;

    /// <summary>
    /// Najde pozvánku podle dlouhého tajemství nebo krátkého kódu a řekne,
    /// proč neplatí — nebo <c>null</c> jako důvod, když platí.
    /// <para>
    /// <b>Důvody se rozlišují</b> (konzilium posádky, ZAVER bod 7): druhý sken
    /// téhož QR má dostat „Tenhle QR už použil jiný telefon", ne „neplatí".
    /// Dřív se to schválně slévalo, aby z odpovědi nešlo nic vyčíst. U dlouhého
    /// tajemství ze 32 bajtů není co hádat; u krátkého kódu hádání brzdí
    /// <see cref="LimitKratkehoKodu"/> a „použitá" útočníkovi nedá klíč.
    /// </para>
    /// </summary>
    public async Task<(PozvankaKlice? Pozvanka, string? Duvod)> NajdiPozvankuAsync(
        string? kod, CancellationToken ct)
    {
        // Bez sledování: spotřeba jde podmíněným zápisem mimo změnový tracker
        // a sledovaná instance by pak v témže kontextu dál tvrdila „neuplatněná".
        IQueryable<PozvankaKlice> dotaz = db.Pozvanky.AsNoTracking().Include(p => p.Lod).Include(p => p.Zavod);
        if (JeKratkyKod(kod))
        {
            var upraveny = Kody.Uprav(kod);
            if (upraveny.Length != Kody.Delka) return (null, DuvodPozvanky.Neplatna);
            var otisk = Otisk(upraveny);
            dotaz = dotaz.Where(p => p.OtiskKratky == otisk);
        }
        else
        {
            var otisk = Otisk(kod!.Trim());
            dotaz = dotaz.Where(p => p.Otisk == otisk);
        }

        var pozvanka = await dotaz.FirstOrDefaultAsync(ct);
        if (pozvanka is null) return (null, DuvodPozvanky.Neplatna);
        if (pozvanka.UplatnenaV is not null) return (pozvanka, DuvodPozvanky.Pouzita);
        if (pozvanka.PlatiDo <= cas.GetUtcNow()) return (pozvanka, DuvodPozvanky.Vyprsela);
        return (pozvanka, null);
    }

    /// <summary>
    /// Náhled pozvánky: loď, číslo plachty a jméno. <b>Nic nespotřebuje</b>
    /// a nic nezapíše; neplatná pozvánka vrátí důvod.
    /// </summary>
    public async Task<(NahledPozvankyDto? Nahled, string? Duvod)> NahledAsync(
        string? kod, CancellationToken ct)
    {
        var (p, duvod) = await NajdiPozvankuAsync(kod, ct);
        if (duvod is not null || p is null) return (null, duvod ?? DuvodPozvanky.Neplatna);
        return (new NahledPozvankyDto(
            p.LodId, p.Lod?.Nazev ?? "", p.Lod?.CisloPlachty, p.Jmeno, p.PlatiDo,
            p.ZavodId, p.Zavod?.Nazev, p.Zavod?.Datum, p.Zavod is null ? null : p.Zavod.DatumKonce ?? p.Zavod.Datum), null);
    }

    /// <summary>
    /// Vymění pozvánku za klíč. Vrací <c>null</c>, když neprošla; důvod
    /// řekne <see cref="ZkusUplatnitAsync"/>.
    /// </summary>
    public async Task<UplatneniDto?> UplatniAsync(string kod, CancellationToken ct) =>
        (await ZkusUplatnitAsync(kod, ct)).Uplatneni;

    /// <summary>
    /// Vymění pozvánku — dlouhým tajemstvím z QR, nebo krátkým kódem — za
    /// klíč. Když neprojde, vrátí důvod (<see cref="DuvodPozvanky"/>).
    /// <para>
    /// <b>Spotřebuje se podmíněným zápisem</b>, ne přečtením a uložením: dva
    /// telefony se stejným QR ve stejné chvíli by si jinak oba přečetly
    /// neuplatněnou pozvánku a oba dostaly klíč. Klíč a spotřeba jdou
    /// v jedné transakci.
    /// </para>
    /// </summary>
    /// <param name="ucet">
    /// Účet přihlášený v appce, která pozvánku uplatňuje — <c>null</c> u
    /// telefonu bez účtu. Zapíše se jako držitel telefonu a u QR na regatu
    /// jako člen posádky; nikdy se nehledá podle jména.
    /// </param>
    public async Task<(UplatneniDto? Uplatneni, string? Duvod)> ZkusUplatnitAsync(
        string? kod, CancellationToken ct, Guid? ucet = null)
    {
        var (pozvanka, duvod) = await NajdiPozvankuAsync(kod, ct);
        if (duvod is not null || pozvanka is null) return (null, duvod ?? DuvodPozvanky.Neplatna);
        // Stálá pozvánka k půjčovní lodi: značka ji zneplatnila, a kdyby
        // přece zbyla, stálý klíč z ní nevznikne (trigger by zápis odmítl).
        if (pozvanka.ZavodId is null && pozvanka.Lod is { Pujcovni: true })
            return (null, DuvodPozvanky.Vyprsela);

        // QR na regatu: účast lodi B na té regatě, do jejíž posádky se zapíše.
        var posadka = new PosadkaNaRegatu(db, cas);
        int? ucastB = pozvanka.ZavodId is { } zid
            ? await db.Ucasti.Where(u => u.ZavodId == zid && u.Prihlaska!.LodId == pozvanka.LodId)
                .Select(u => (int?)u.Id).FirstOrDefaultAsync(ct)
            : null;
        // <b>Na regatě jedna role</b>: kapitán jiné lodi téže regaty se do
        // posádky nepřidá. Pozvánka se nespotřebuje — patří jinému telefonu.
        if (ucet is { } u0 && pozvanka.ZavodId is { } z0 && ucastB is { } b0
            && await posadka.KapitanJinde(u0, z0, b0, ct) is not null)
            return (null, DuvodPozvanky.KapitanJinde);

        var ted = cas.GetUtcNow();
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var spotrebovano = await db.Pozvanky
            .Where(p => p.Id == pozvanka.Id && p.UplatnenaV == null)
            .ExecuteUpdateAsync(n => n.SetProperty(p => p.UplatnenaV, ted), ct);
        if (spotrebovano == 0) return (null, DuvodPozvanky.Pouzita);

        var klic = Tajemstvi();
        var z = pozvanka.Zavod;
        var posledniDen = z is null ? (DateOnly?)null : z.DatumKonce ?? z.Datum;
        var novy = new KlicLodi
        {
            LodId = pozvanka.LodId,
            Otisk = Otisk(klic),
            Jmeno = pozvanka.Jmeno,
            VydalUcetId = pozvanka.VydalUcetId,
            VydanV = ted,
            ZavodId = z?.Id,
            PlatiOd = z is null ? null : ZacatekKliceNaRegatu(z.Datum),
            PlatiDo = posledniDen is { } d ? KonecKliceNaRegatu(d) : null,
            DrzitelUcetId = ucet,
            Kormidelnik = pozvanka.Kormidelnik && pozvanka.VydalKlicId is null,
            VydalKlicId = pozvanka.VydalKlicId,
        };
        // <b>Klíč od kormidelníka dědí konec jeho klíče</b> (mez 2): kdyby
        // klíč kormidelníka skončil dřív, nepřežije ho ani posádka.
        if (pozvanka.VydalKlicId is { } odKlice)
        {
            var rodic = await db.Klice.AsNoTracking().Where(k => k.Id == odKlice)
                .Select(k => new { k.ZavodId, k.PlatiOd, k.PlatiDo }).FirstOrDefaultAsync(ct);
            if (rodic is null || rodic.ZavodId != novy.ZavodId) return (null, DuvodPozvanky.Neplatna);
            novy.PlatiOd = rodic.PlatiOd;
            novy.PlatiDo = rodic.PlatiDo;
        }
        db.Klice.Add(novy);
        await db.SaveChangesAsync(ct);

        // <b>Jeden sken, zápis do posádky</b> (posádka na regatu, ZÁVĚR bod 2):
        // jméno z pozvánky, jinak z účtu. Bez jména i bez účtu není co psát.
        if (ucastB is { } b)
        {
            var jmeno = pozvanka.Jmeno
                ?? (ucet is { } uu
                    ? await db.Uzivatele.Where(x => x.Id == uu).Select(x => x.Zobrazovane).FirstOrDefaultAsync(ct)
                    : null);
            if (!string.IsNullOrWhiteSpace(jmeno))
                await posadka.PridejAsync(b, jmeno, ucet, PuvodClena.QrNaRegatu, ucet, ct);
        }
        await tx.CommitAsync(ct);

        var serieSlug = z is null
            ? null
            : await db.Serie.AsNoTracking().Where(x => x.Id == z.SerieId).Select(x => x.Slug).FirstOrDefaultAsync(ct);

        return (new UplatneniDto(
            klic, pozvanka.LodId, pozvanka.Lod?.Nazev ?? "", pozvanka.Jmeno, pozvanka.Lod?.CisloPlachty,
            novy.ZavodId, z?.Nazev, novy.PlatiOd, novy.PlatiDo, posledniDen,
            pozvanka.Lod?.Pujcovni ?? false, novy.Kormidelnik, serieSlug, z?.Slug), null);
    }

    /// <summary>Hlavička, ve které telefon posílá svůj klíč.</summary>
    public const string Hlavicka = "X-Klic-Lodi";

    /// <summary>
    /// Najde klíč podle hlavičky požadavku. `null` u chybějícího, neznámého,
    /// odepnutého i odebraného — <b>všechny případy dopadnou stejně</b>, aby
    /// se z odpovědi nedalo nic vyčíst.
    /// </summary>
    public async Task<KlicLodi?> ZHlavickyAsync(HttpContext ctx, CancellationToken ct)
    {
        var hodnota = ctx.Request.Headers[Hlavicka].ToString();
        return string.IsNullOrWhiteSpace(hodnota)
            ? null
            : await OverAsync(hodnota, ct, VerzeAppky.Z(ctx));
    }

    /// <summary>
    /// Najde klíč podle tajemství a zapíše, že se ozval. Vrací `null`
    /// u neznámého, odebraného i odepnutého — volající z toho nemá co číst.
    /// <para>
    /// S ozváním se zapíše i <paramref name="verze"/> appky — v tomtéž
    /// uložení, k identitě, kterou klíč právě prokázal. Bez platné hlavičky
    /// zůstane uložené hlášení, jak bylo.
    /// </para>
    /// </summary>
    public async Task<KlicLodi?> OverAsync(string klic, CancellationToken ct, VerzeAppky? verze = null)
    {
        var otisk = Otisk(klic);
        var nalezeny = await db.Klice.FirstOrDefaultAsync(k => k.Otisk == otisk, ct);
        var ted = cas.GetUtcNow();
        if (nalezeny is null || !nalezeny.PlatnyV(ted)) return null;

        nalezeny.PosledniPouzitiV = ted;
        if (verze is not null) VerzeAppky.Zapis(nalezeny, verze, ted);
        await db.SaveChangesAsync(ct);
        return nalezeny;
    }

    /// <summary>
    /// <b>Je klíč z hlavičky odepnutý ze sledování?</b> Ptá se jen ten, komu
    /// <see cref="ZHlavickyAsync"/> vrátil <c>null</c> — a chce telefonu
    /// říct proč (krok 2a posádky na regatu).
    /// <para>
    /// <b>Z odpovědi se nedá vyčíst nic nového.</b> Kladnou odpověď dostane
    /// jen ten, kdo drží přesně tohle tajemství, a ten se totéž dozví
    /// z <c>GET /klice/sledovani</c> (<see cref="ProSebeAsync"/> odepnutý
    /// pouští). Chybějící, neznámý i odebraný klíč dopadnou stejně —
    /// <c>false</c> —, takže zkoušení klíčů naslepo se nic nedozví.
    /// </para>
    /// </summary>
    public async Task<bool> OdepnutyAsync(HttpContext ctx, CancellationToken ct)
    {
        var hodnota = ctx.Request.Headers[Hlavicka].ToString();
        if (string.IsNullOrWhiteSpace(hodnota)) return false;

        var otisk = Otisk(hodnota);
        return await db.Klice.AnyAsync(k => k.Otisk == otisk && k.OdebranV == null && !k.Sleduje, ct);
    }

    /// <summary>
    /// Najde klíč, kterým se telefon hlásí <b>sám o sobě</b>: stačí, že
    /// existuje a není odebraný.
    /// <para>
    /// <b>Odepnutý projde schválně.</b> Jinak by se telefon nemohl připnout
    /// zpátky a odepnutí by bylo jednosměrné — tedy k ničemu právě v tom
    /// případě, kvůli kterému vzniklo: *„odjel po prvním dni domů"* a příští
    /// den jede zas.
    /// </para>
    /// <para>
    /// <b>Použití se tu nerazítkuje.</b> <c>PosledniPouzitiV</c> odpovídá
    /// kapitánovi na otázku „ozval se ten telefon?", a ta je o posílání
    /// poloh; dotaz na vlastní nastavení by ji přepsal na „appka je
    /// otevřená".
    /// </para>
    /// </summary>
    public Task<KlicLodi?> ProSebeAsync(HttpContext ctx, CancellationToken ct) =>
        ProSebeAsync(ctx.Request.Headers[Hlavicka].ToString(), ct);

    /// <summary>
    /// Hlavička druhého slotu telefonu, klíče na regatu. Posílá ji jen
    /// registrace k upozorněním (ZA5): ta chce znát oba klíče, které telefon
    /// drží, ne jen ten, za který zrovna vysílá.
    /// </summary>
    public const string HlavickaNaRegatu = "X-Klic-Lodi-Regata";

    /// <summary>Totéž co <see cref="ProSebeAsync(HttpContext, CancellationToken)"/> nad hodnotou tajemství.</summary>
    public async Task<KlicLodi?> ProSebeAsync(string? hodnota, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(hodnota)) return null;

        var otisk = Otisk(hodnota);
        var nalezeny = await db.Klice.FirstOrDefaultAsync(k => k.Otisk == otisk, ct);
        // Klíč na regatu po jejím konci zanikl — telefon o sobě nic nového nezjistí.
        return nalezeny is { OdebranV: null } && (nalezeny.PlatiDo is null || cas.GetUtcNow() < nalezeny.PlatiDo)
            ? nalezeny
            : null;
    }

    /// <summary>
    /// Odepne nebo zase připne klíč <b>sám jeho držitel</b>. Plán to žádá
    /// výslovně (*Telefon jako mobilní klíč k lodi*): „kdo odjíždí, vypne si
    /// to sám a není odkázaný na to, že na něj někdo nezapomene."
    /// <para>
    /// Je to tatáž změna jako <see cref="SledujAsync"/>, jen se o ni hlásí
    /// telefon místo kapitána. <b>Odebrat se sám nemůže</b> — to je zásah do
    /// posádky a zůstává kapitánovi; tohle je jen „dneska nejedu".
    /// </para>
    /// </summary>
    public async Task<bool> SledujSamAsync(KlicLodi klic, bool sleduj, CancellationToken ct)
    {
        klic.Sleduje = sleduj;
        await db.SaveChangesAsync(ct);
        return klic.Sleduje;
    }

    /// <summary>
    /// <b>Telefon se ozval</b> (R3) — zapíše čas a stav baterie.
    /// <para>
    /// <b>Tohle je první cesta, kudy baterie opravdu doteče.</b> Do
    /// 7. 11. 2026 se <see cref="KlicLodi.BaterieProcent"/> plnilo
    /// <b>jedině z dávky bodů trasy</b> (<c>TrasySprava</c>), tedy až
    /// z vody — takže přehled pořadatele v klubovně, kde se vybitý telefon
    /// dá ještě spravit, ukazoval procenta prázdná. Režim „hlásím se“ je
    /// přináší na břeh.
    /// </para>
    /// <para>
    /// <b>Ozve se i odepnutý klíč.</b> „Tuhle regatu nejedu“ neznamená
    /// „nejsem", a kdyby se hlášení odmítalo, telefon by se nedozvěděl,
    /// proč neposílá. Nahrávat ale nezačne: to řeší endpoint tím, že mu
    /// nepošle čas.
    /// </para>
    /// <para>
    /// <c>null</c> u procent <b>nepřepíše</b> poslední známou hodnotu.
    /// „Neříkám“ není „nevím nic“ — simulátor baterii nezná a starší appka
    /// ji neposílá, a bylo by horší zapomenout, co se vědělo.
    /// </para>
    /// </summary>
    public async Task HlasSeAsync(
        KlicLodi klic, int? baterieProcent, CancellationToken ct, VerzeAppky? verze = null)
    {
        var ted = cas.GetUtcNow();
        klic.PosledniPouzitiV = ted;
        if (baterieProcent is { } procent) klic.BaterieProcent = procent;
        // Hlásí se úloha na pozadí, takže tohle je cesta, kudy verze doteče
        // i z telefonu, který appku zrovna nemá otevřenou.
        if (verze is not null) VerzeAppky.Zapis(klic, verze, ted);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// <b>Klíč na regatu, která skončila, se nevypisuje</b>: zanikl sám
    /// a kapitán s ním nemá co dělat.
    /// </summary>
    public async Task<List<KlicDto>> SeznamAsync(int lodId, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        return await db.Klice
            .Where(k => k.LodId == lodId && (k.PlatiDo == null || k.PlatiDo > ted))
            .OrderBy(k => k.VydanV)
            .Select(k => new KlicDto(
                k.Id, k.Jmeno, k.VydanV, k.PosledniPouzitiV, k.Sleduje, k.OdebranV != null,
                k.ZavodId, k.Zavod != null ? k.Zavod.Nazev : null, k.PlatiDo))
            .ToListAsync(ct);
    }

    /// <summary>
    /// Dočasné odepnutí z trackingu, nebo zase připnutí. Člen posádky
    /// zůstává — tuhle regatu jen nejede.
    /// </summary>
    public async Task<bool> SledujAsync(int lodId, int klicId, bool sleduj, CancellationToken ct)
    {
        var k = await db.Klice.FirstOrDefaultAsync(x => x.Id == klicId && x.LodId == lodId, ct);
        if (k is null || k.OdebranV is not null) return false;

        k.Sleduje = sleduj;
        await db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>Stavy účasti, ve kterých loď na regatě závodí. Totéž co v `PolohySprava`.</summary>
    private static readonly StavUcasti[] NaZavode = [StavUcasti.Prihlasena, StavUcasti.Potvrzena];

    /// <summary>
    /// Klíče všech lodí, které jedou tuhle regatu — <b>pořadatelův pohled</b>.
    /// <para>
    /// Je to tentýž výpis jako kapitánův, jen přes celé pole: otázka před
    /// procedurou zní *„má celé pole zapnutý tracker?"*, a na tu odpověď
    /// „zeptej se dvaadvaceti kapitánů" neodpovídá. Loď bez jediného klíče
    /// se vrací taky, právě proto.
    /// </para>
    /// </summary>
    public async Task<List<KliceLodiDto>> ProRegatuAsync(int zavodId, CancellationToken ct)
    {
        var lode = await db.Ucasti
            .Where(u => u.ZavodId == zavodId && NaZavode.Contains(u.Stav))
            .Select(u => new
            {
                u.Prihlaska!.LodId,
                u.Prihlaska.Lod!.Nazev,
                u.Prihlaska.Lod.CisloPlachty,
            })
            .ToListAsync(ct);

        // Klíče na jiné regaty se pořadatele téhle netýkají.
        var klice = await db.Klice
            .Where(k => lode.Select(l => l.LodId).Contains(k.LodId)
                && (k.PlatiDo == null || k.ZavodId == zavodId))
            .OrderBy(k => k.VydanV)
            .Select(k => new
            {
                k.LodId,
                // Baterie a platforma jen v pořadatelově pohledu: Lodě na vodě
                // ukazují stav každého telefonu (DR15) a na iPhonu se jiná
                // aplikace nepozná (DR7).
                Dto = new KlicDto(
                    k.Id, k.Jmeno, k.VydanV, k.PosledniPouzitiV, k.Sleduje, k.OdebranV != null,
                    k.ZavodId, k.Zavod != null ? k.Zavod.Nazev : null, k.PlatiDo,
                    k.BaterieProcent, k.VerzePlatforma, k.Kormidelnik),
            })
            .ToListAsync(ct);

        return
        [
            .. lode
                .DistinctBy(l => l.LodId)
                .OrderBy(l => l.Nazev)
                .Select(l => new KliceLodiDto(
                    l.LodId, l.Nazev, l.CisloPlachty,
                    [.. klice.Where(k => k.LodId == l.LodId).Select(k => k.Dto)])),
        ];
    }

    /// <summary>
    /// Klíč, na který pořadatel té regaty dosáhne — tedy klíč lodi, která ji
    /// <b>jede</b>. Vrací <c>null</c> jinak, aby role na jedné regatě
    /// neotvírala cizí lodě.
    /// </summary>
    public async Task<KlicLodi?> NaRegateAsync(int zavodId, int klicId, CancellationToken ct)
    {
        var klic = await db.Klice.FirstOrDefaultAsync(k => k.Id == klicId, ct);
        if (klic is null) return null;

        var jede = await db.Ucasti.AnyAsync(
            u => u.ZavodId == zavodId && NaZavode.Contains(u.Stav)
                 && u.Prihlaska!.LodId == klic.LodId, ct);

        return jede ? klic : null;
    }

    /// <summary>Trvalé odebrání. Klíč zaniká a nedá se oživit.</summary>
    public async Task<bool> OdeberAsync(int lodId, int klicId, CancellationToken ct)
    {
        var k = await db.Klice.FirstOrDefaultAsync(x => x.Id == klicId && x.LodId == lodId, ct);
        if (k is null) return false;

        k.OdebranV ??= cas.GetUtcNow();
        k.Sleduje = false;
        await db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>
    /// Tajemství z kryptografického generátoru, ne z `Random`.
    /// <para>
    /// Base64 bez znaků, které se pletou v URL — klíč i kód cestují
    /// v odkazu z QR.
    /// </para>
    /// </summary>
    private static string Tajemstvi() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');

    /// <summary>
    /// SHA-256 stačí: tajemství je náhodných 32 bajtů, ne heslo vymyšlené
    /// člověkem, takže slovníkový útok nemá co zkoušet a pomalá funkce by
    /// jen zdržovala ověření u každé dávky.
    /// </summary>
    private static string Otisk(string tajemstvi) =>
        Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(tajemstvi)));
}
