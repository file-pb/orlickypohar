using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Appka;

namespace OrlickyPohar.Api.Features.Upozorneni;

/// <summary>
/// Zápis do outboxu a evidence zařízení.
///
/// <para>
/// <b>Zápis do fronty nesmí být vlastní transakce.</b> Metody tu jen
/// přidávají do <c>DbContext</c> a <b>neukládají</b> — volající je zavolá
/// v téže transakci, ve které ukládá svou změnu. O to v outboxu jde: buď
/// se uloží změna i úkol k odeslání, nebo nic.
/// </para>
/// </summary>
public class UpozorneniSprava(AppDbContext db, TimeProvider cas)
{
    /// <summary>
    /// Přidá úkol k odeslání. <b>Neukládá</b> — viz poznámka u třídy.
    /// </summary>
    public Odeslani Zarad(
        string odber, string titulek, string text, string? cesta = null,
        /// <summary>
        /// Zpráva, která nesnese minutu — odesílací úloha se kvůli ní
        /// probudí hned (nález R18, 28. 10. 2026). Viz <see cref="Odeslani.Spesne"/>.
        /// </summary>
        bool spesne = false,
        /// <summary>Pole pro appku navíc k cestě (API-3), viz <see cref="Odeslani.Data"/>.</summary>
        IReadOnlyDictionary<string, string>? data = null)
    {
        var ukol = new Odeslani
        {
            Odber = odber,
            Titulek = titulek,
            Text = text,
            Cesta = cesta,
            Data = data is null or { Count: 0 } ? null : System.Text.Json.JsonSerializer.Serialize(data),
            VzniklV = cas.GetUtcNow(),
            Spesne = spesne,
        };
        db.Odeslani.Add(ukol);
        return ukol;
    }

    /// <summary>
    /// Přidá e-mail k odeslání. <b>Neukládá</b> — viz poznámka u třídy.
    /// </summary>
    public Odeslani ZaradEmail(string adresa, string predmet, string text, string? cesta = null)
    {
        var ukol = new Odeslani
        {
            Druh = DruhOdeslani.Email,
            Odber = adresa.Trim(),
            Titulek = predmet.Length > 120 ? predmet[..120] : predmet,
            Text = text.Length > 400 ? text[..400] : text,
            Cesta = cesta,
            VzniklV = cas.GetUtcNow(),
        };
        db.Odeslani.Add(ukol);
        return ukol;
    }

    /// <summary>
    /// Zapíše zařízení, nebo obnoví to, které už token má. Vrací text chyby.
    ///
    /// <para>
    /// <b>Registrace je idempotentní.</b> Appka ji posílá, když se změní token
    /// (po přeinstalaci) nebo odběry — druhý zápis téhož tokenu proto jen
    /// přepíše odběry a čas, ne aby založil druhé zařízení.
    /// </para>
    /// <para>
    /// <b>Verze appky jde s ní</b> (<paramref name="verze"/>). Appka od
    /// 27. 11. 2026 registraci jednou zopakuje po každé nové verzi
    /// (<c>obnovRegistraci</c> v app/src/lib/upozorneni.ts) — do té doby
    /// chodila jen při změně odběru a verze u zařízení zamrzala. Zařízení je
    /// jediná identita, kterou má i telefon bez účtu a bez klíče, ale je
    /// <b>neověřená</b>: PUT /zarizeni je bez přihlášení, takže verze u ní je
    /// orientační. Až za kontrolou tvaru tokenu — odmítnutá registrace
    /// nezapíše nic, ani verzi.
    /// </para>
    /// <para>
    /// <b>Účet se přepisuje vždycky</b> (<paramref name="uzivatelId"/>):
    /// registrace bez ověřené identity vazbu maže. Viz
    /// <see cref="Zarizeni.UzivatelId"/>.
    /// </para>
    /// </summary>
    public async Task<string?> ZapisZarizeniAsync(
        string? token, PlatformaZarizeni platforma, IReadOnlyList<string> odbery, CancellationToken ct,
        VerzeAppky? verze = null, Guid? uzivatelId = null,
        int? klicLodiId = null, int? klicNaRegatuId = null)
    {
        if (Odbery.ProcNejdeZapsat(token, odbery) is { } chyba) return chyba;

        var ted = cas.GetUtcNow();
        var zarizeni = await db.Zarizeni.FirstOrDefaultAsync(z => z.Token == token, ct);
        if (zarizeni is null)
        {
            zarizeni = new Zarizeni
            {
                Token = token!,
                Platforma = platforma,
                Odbery = Features.Upozorneni.Odbery.DoSloupce(odbery),
                ZapsanoV = ted,
                NaposledyV = ted,
            };
            db.Zarizeni.Add(zarizeni);
        }
        else
        {
            zarizeni.Platforma = platforma;
            zarizeni.Odbery = Features.Upozorneni.Odbery.DoSloupce(odbery);
            zarizeni.NaposledyV = ted;
        }
        zarizeni.UzivatelId = uzivatelId;
        zarizeni.KlicLodiId = klicLodiId;
        zarizeni.KlicNaRegatuId = klicNaRegatuId;

        if (verze is not null) VerzeAppky.Zapis(zarizeni, verze, ted);

        await db.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>
    /// Úkoly, které teď čekají na odeslání — nejstarší napřed.
    ///
    /// <para>
    /// Vzdané se neberou a ty s <c>ZkusitPo</c> v budoucnu taky ne: po
    /// chybě se čeká, aby se při výpadku Expa nevolalo v těsné smyčce.
    /// </para>
    /// <para>
    /// <b>E-maily jen se zapnutou poštou</b> (<paramref name="emaily"/>).
    /// Bez hesla k SMTP čekají a do dávky se nepočítají — jinak by jich
    /// padesát zablokovalo push, který odejít může.
    /// </para>
    /// </summary>
    public async Task<List<Odeslani>> CekajiciAsync(CancellationToken ct, bool emaily = true)
    {
        var ted = cas.GetUtcNow();
        var cekajici = db.Odeslani
            .Where(o => o.OdeslanoV == null && !o.Vzdano && (o.ZkusitPo == null || o.ZkusitPo <= ted));

        var pushe = await cekajici
            .Where(o => o.Druh != DruhOdeslani.Email)
            .OrderBy(o => o.VzniklV).ThenBy(o => o.Id)
            .Take(Features.Upozorneni.Odbery.DavkaOdeslani)
            .ToListAsync(ct);

        // <b>E-maily po dávkách</b> (konzilium vstup-navstevnika, Filip
        // 11. 12. 2026): pošle se, co se vejde, a další dávka jede až po
        // okně. Strop spojení na Zoner hlídá firewall a nad ním zahazuje
        // potichu; ve frontě se nic neztratí.
        var volno = emaily ? Math.Max(0, PostaDavka.Davka - await OdeslanoVOkneAsync(ted, ct)) : 0;
        var maily = volno == 0
            ? []
            : await cekajici
                .Where(o => o.Druh == DruhOdeslani.Email)
                .OrderBy(o => o.VzniklV).ThenBy(o => o.Id)
                .Take(volno)
                .ToListAsync(ct);

        return pushe.Concat(maily).OrderBy(o => o.VzniklV).ThenBy(o => o.Id).ToList();
    }

    private Task<int> OdeslanoVOkneAsync(DateTimeOffset ted, CancellationToken ct)
    {
        var od = ted - PostaDavka.Okno;
        return db.Odeslani.CountAsync(o => o.Druh == DruhOdeslani.Email && o.OdeslanoV > od, ct);
    }

    /// <summary>Stav pošty pro správu: kolik čeká a kdy jede další dávka.</summary>
    public async Task<PostaStavDto> StavPostyAsync(bool zapnuto, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        var od = ted - PostaDavka.Okno;
        var ceka = await db.Odeslani.CountAsync(
            o => o.Druh == DruhOdeslani.Email && o.OdeslanoV == null && !o.Vzdano, ct);
        var vOkne = await db.Odeslani
            .Where(o => o.Druh == DruhOdeslani.Email && o.OdeslanoV > od)
            .OrderBy(o => o.OdeslanoV)
            .Select(o => o.OdeslanoV!.Value)
            .ToListAsync(ct);
        var vzdano = await db.Odeslani.CountAsync(o => o.Druh == DruhOdeslani.Email && o.Vzdano, ct);

        // Místo v dávce se uvolní, až nejstarší mail z okna z okna vypadne.
        DateTimeOffset? dalsi = ceka == 0 || vOkne.Count < PostaDavka.Davka
            ? null
            : vOkne[vOkne.Count - PostaDavka.Davka] + PostaDavka.Okno;

        return new PostaStavDto(zapnuto, ceka, vOkne.Count, vzdano, PostaDavka.Davka,
            (int)PostaDavka.Okno.TotalMinutes, dalsi);
    }

    /// <summary>
    /// Tokeny zařízení, která tenhle odběr mají. Odběr účtu
    /// (<see cref="Odbery.Ucet"/>) se hledá podle vlastníka zařízení,
    /// ne ve sloupci odběrů.
    /// </summary>
    public Task<List<string>> TokenyAsync(string odber, CancellationToken ct)
    {
        if (odber.StartsWith(Features.Upozorneni.Odbery.PredponaUctu, StringComparison.Ordinal))
        {
            if (!Guid.TryParse(odber[Features.Upozorneni.Odbery.PredponaUctu.Length..], out var ucet))
                return Task.FromResult(new List<string>());
            return db.Zarizeni.Where(z => z.UzivatelId == ucet).Select(z => z.Token).ToListAsync(ct);
        }

        if (Features.Upozorneni.Odbery.ZeZavodu(odber) is { } regata)
            return TokenyRegatyAsync(odber, regata.Serie, regata.Zavod, ct);

        if (Features.Upozorneni.Odbery.ZLodi(odber) is { } lod)
            return TokenyRegatyAsync(odber, lod.Serie, lod.Zavod, ct, lod.Prihlaska);

        return db.Zarizeni
            // `LIKE` nad sloupcem s čárkami: hledá se odběr jako celá
            // položka, ne podřetězec — jinak by „serie:2026" chytilo
            // i „serie:2026-nanecisto".
            .Where(z => (z.Odbery + ",").Contains(odber + ","))
            .Select(z => z.Token)
            .ToListAsync(ct);
    }

    /// <summary>Označí úkol za odeslaný.</summary>
    /// <summary>
    /// Push lodím na regatě (kanál regaty, viz <see cref="Odbery.Zavod"/>).
    /// Titulek je název regaty; text bere z <see cref="Zpravy"/>.
    /// <b>Neukládá</b> — patří do transakce volajícího.
    /// </summary>
    public async Task ZaradRegateAsync(
        int zavodId, string text, CancellationToken ct, string? podcesta = null, bool spesne = false)
    {
        var z = await db.Zavody.Where(x => x.Id == zavodId)
            .Select(x => new { x.Nazev, x.Slug, Serie = x.Serie!.Slug }).FirstAsync(ct);
        Zarad(Features.Upozorneni.Odbery.Zavod(z.Serie, z.Slug), z.Nazev, text,
            $"/serie/{z.Serie}/zavody/{z.Slug}{podcesta}", spesne);
    }

    /// <summary>
    /// <b>Push jedné lodi na regatě</b> (ZA6-2): přes čáru a OCS se ostatních
    /// netýká. Titulek je název regaty. <b>Neukládá.</b>
    /// </summary>
    public async Task ZaradLodiAsync(
        int zavodId, int prihlaskaId, string text, CancellationToken ct, bool spesne = false)
    {
        var z = await db.Zavody.Where(x => x.Id == zavodId)
            .Select(x => new { x.Nazev, x.Slug, Serie = x.Serie!.Slug }).FirstAsync(ct);
        Zarad(Features.Upozorneni.Odbery.Lod(z.Serie, z.Slug, prihlaskaId), z.Nazev, text,
            $"/zavodnik", spesne);
    }

    /// <summary>
    /// Mail kapitánům lodí přihlášených na regatu (účast ne zrušená):
    /// kontakt z přihlášky, jinak poslední známý kontakt kormidelníka —
    /// tentýž, kam jde zpráva o přihlášce. Každá adresa jednou.
    /// <b>Neukládá.</b>
    /// </summary>
    public async Task ZaradMailKapitanumAsync(int zavodId, string co, string text, CancellationToken ct)
    {
        var z = await db.Zavody.Where(x => x.Id == zavodId)
            .Select(x => new { x.Nazev, x.Slug, Serie = x.Serie!.Slug }).FirstAsync(ct);
        var adresy = await db.Ucasti
            .Where(u => u.ZavodId == zavodId && u.Stav != Features.Zavody.StavUcasti.Zrusena)
            .Select(u => u.KontaktEmail ?? db.Set<OrlickyPohar.Api.Features.Lode.KontaktOsoby>()
                .Where(k => k.OsobaId == u.KormidelnikId)
                .OrderByDescending(k => k.ZadanoV).Select(k => k.Email).FirstOrDefault())
            .ToListAsync(ct);
        foreach (var adresa in adresy.Select(Features.Zavody.ZpravaKapitanovi.Adresa).OfType<string>()
                     .Distinct(StringComparer.OrdinalIgnoreCase))
            ZaradEmail(adresa, Zpravy.PredmetMailu(z.Nazev, co), text, $"/serie/{z.Serie}/zavody/{z.Slug}");
    }

    /// <summary>
    /// Telefony lodí na regatě: účty s vazbou k lodi, která má na regatě
    /// účast (ne zrušenou), a členové posádky s účtem; telefony, které drží
    /// platný klíč takové lodi (ZA5, posádka bez účtu); k tomu zařízení,
    /// která si regatu zapsala výslovně.
    /// <para>
    /// <b>Klíč musí platit teď</b>: odebraný ani odepnutý („dneska nejedu")
    /// zprávu nedostane a klíč na regatu jen tu svou, dokud nepropadl.
    /// </para>
    /// </summary>
    private async Task<List<string>> TokenyRegatyAsync(
        string odber, string serie, string zavod, CancellationToken ct, int? prihlaska = null)
    {
        var ucasti = db.Ucasti.Where(u => u.Zavod!.Slug == zavod && u.Zavod.Serie!.Slug == serie
                                          && u.Stav != Features.Zavody.StavUcasti.Zrusena
                                          && (prihlaska == null || u.PrihlaskaId == prihlaska));
        var ucty = db.VazbyKLodim
            .Where(v => ucasti.Any(u => u.Prihlaska!.LodId == v.LodId))
            .Select(v => (Guid?)v.UzivatelId)
            .Union(db.ClenovePosadky
                .Where(c => c.UzivatelId != null && ucasti.Any(u => u.Id == c.UcastId))
                .Select(c => c.UzivatelId));

        var ted = cas.GetUtcNow();
        var klice = db.Klice
            .Where(k => k.OdebranV == null && k.Sleduje && (k.PlatiDo == null || ted < k.PlatiDo)
                        && (k.ZavodId == null || ucasti.Any(u => u.ZavodId == k.ZavodId))
                        && ucasti.Any(u => u.Prihlaska!.LodId == k.LodId))
            .Select(k => (int?)k.Id);

        return await db.Zarizeni
            .Where(z => (z.UzivatelId != null && ucty.Contains(z.UzivatelId))
                        || (z.KlicLodiId != null && klice.Contains(z.KlicLodiId))
                        || (z.KlicNaRegatuId != null && klice.Contains(z.KlicNaRegatuId))
                        || (z.Odbery + ",").Contains(odber + ","))
            .Select(z => z.Token)
            .Distinct()
            .ToListAsync(ct);
    }

    public async Task HotovoAsync(Odeslani ukol, CancellationToken ct)
    {
        ukol.OdeslanoV = cas.GetUtcNow();
        ukol.Chyba = null;
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Zapíše neúspěch a posune další pokus; po vyčerpání pokusů se úkol
    /// vzdá, aby neblokoval frontu donekonečna.
    /// </summary>
    public async Task NepovedloSeAsync(Odeslani ukol, string chyba, CancellationToken ct)
    {
        ukol.Pokusu++;
        ukol.Chyba = chyba.Length > 500 ? chyba[..500] : chyba;
        ukol.Vzdano = ukol.Pokusu >= Features.Upozorneni.Odbery.NejvicPokusu;
        ukol.ZkusitPo = ukol.Vzdano
            ? null
            : cas.GetUtcNow() + Features.Upozorneni.Odbery.ZkusitZa(ukol.Pokusu);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Zahodí zařízení, která Expo označilo za neexistující.
    ///
    /// <para>
    /// <b>Odinstalovaná appka se nedozví, že se odhlásila.</b> Expo na
    /// takový token odpoví <c>DeviceNotRegistered</c> — bez úklidu by
    /// tabulka rostla o mrtvé tokeny, na které se marně volá při každé
    /// zprávě.
    /// </para>
    /// </summary>
    public async Task ZahodZarizeniAsync(IReadOnlyCollection<string> tokeny, CancellationToken ct)
    {
        if (tokeny.Count == 0) return;
        await db.Zarizeni.Where(z => tokeny.Contains(z.Token)).ExecuteDeleteAsync(ct);
    }
}

/// <summary>
/// Dávka pošty: nejvýš <see cref="Davka"/> e-mailů za <see cref="Okno"/>.
/// <b>Proč dvacet za hodinu a půl.</b> Firewall pouští na Zoner 30 spojení
/// za hodinu a sdílí je se Zitadelem, který posílá ověření a obnovu hesla —
/// ten musí projít vždycky. Dvacet za devadesát minut nechá v každé hodině
/// nejméně deset spojení identitě a dávky se nepřekrývají.
/// </summary>
public static class PostaDavka
{
    public const int Davka = 20;
    public static readonly TimeSpan Okno = TimeSpan.FromMinutes(90);
}

/// <summary>Stav fronty e-mailů pro správce webu.</summary>
public record PostaStavDto(
    bool Zapnuto,
    int Ceka,
    int OdeslanoVOkne,
    int Vzdano,
    int Davka,
    int OknoMinut,
    DateTimeOffset? DalsiDavkaV);
