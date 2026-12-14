using Microsoft.EntityFrameworkCore;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using Kontakty = OrlickyPohar.Api.Features.Lode.Kontakty;
using KontaktOsoby = OrlickyPohar.Api.Features.Lode.KontaktOsoby;

namespace OrlickyPohar.Api.Features.Zavody;

/// <summary>Nová loď z jednotné přihlášky (PL1-7).</summary>
/// <param name="JinaLod">
/// Kapitán u mezikroku „Není to JOY?“ odpověděl <i>Ne, jiná loď</i>. Bez toho
/// shoda jména vrátí 409 s nalezenou lodí.
/// </param>
public record NovaLodNaRegatuVstup(string Nazev, string? CisloPlachty = null, bool JinaLod = false);

/// <summary>
/// <b>Mezikrok přihlášky</b> (409): jméno nové lodi sedí s lodí v poháru,
/// nebo loď vede v poháru někdo jiný a přihlášce chybí důvod.
/// </summary>
/// <param name="VedeJiny">
/// Loď v poháru vede jiný kapitán: přihláška se musí zeptat <i>koupil(a)
/// jsem / půjčil(a) jsem si ji</i> (PL1-8) a poslat <c>zmenaKapitana</c>.
/// </param>
/// <param name="Kapitan">Kdo loď v poháru vede, jménem; <c>null</c>, když nikdo s účtem.</param>
public record ShodaLodiDto(
    string Error, int LodId, string Lod, string? CisloPlachty, string? Kategorie, string? Kapitan, bool VedeJiny);

/// <summary>
/// <b>Jednotná přihláška na regatu i do poháru</b> (PL1, API-2; Filip
/// 15. 12. 2026). Jeden formulář místo přihlášky do poháru a na regatu:
/// loď, která v ročníku ještě není, se do něj přihlásí touž přihláškou
/// a rozhodčí obojí schválí jedním úkonem (<see cref="PrihlaskySprava.PrepniAsync"/>).
/// <para>
/// <b>Jen aditivně.</b> Běží, když přihláška nese <c>druh</c>. Bez něj
/// (dnešní appka) jede beze změny <see cref="PrihlaskySprava.ZUctuKapitanaAsync"/>.
/// </para>
/// <para>
/// <b>Úprava</b> (<c>PUT</c>) podanou přihlášku přepíše. Čekající
/// a vrácená jde znovu rozhodčímu; schválená jen při změně lodi (číslo
/// plachty, kategorie) nebo kapitána, jinak zůstává schválená.
/// </para>
/// </summary>
public class JednotnaPrihlaska(AppDbContext db, TimeProvider cas, PrihlaskySprava sprava, PosadkaLodi posadka)
{
    public const string ZnakPovinny =
        "Napiš poznávací znak lodi — podle něj vás pozná rozhodčí v cíli. Třeba: červený trup, modrý pruh na plachtě.";
    public const string PujcenaNeznama =
        "Loď, kterou v poháru neznáme, přihlas jako vlastní. Majitele napiš do poznámky pro rozhodčího.";
    public const string NeniCoUpravit = "Tahle loď na regatu přihlášená není. Pošli přihlášku.";
    public const string NejdeUpravit = "Přihlášku v tomhle stavu upravit nejde. Ozvi se rozhodčímu.";
    public const string KategorieUSchvalene =
        "Kategorii lodi v poháru mění rozhodčí. Napiš mu to do poznámky.";

    /// <summary>Výsledek: účast, nebo chyba (400), nebo mezikrok (409).</summary>
    public record Vysledek(int? UcastId, string? Chyba = null, ShodaLodiDto? Shoda = null);

    public async Task<Vysledek> PodejAsync(
        int zavodId, Guid uzivatelId, PrihlaskaKapitanaVstup v, bool uprava, CancellationToken ct)
    {
        var ted = cas.GetUtcNow();
        if (v.Poznamka?.Trim().Length > PrihlaskaKapitana.PoznamkaNejvic)
            return Chyba($"Poznámka má nejvýš {PrihlaskaKapitana.PoznamkaNejvic} znaků.");
        if (v.PocetOsob is { } pocet && pocet is < 1 or > PrihlaskaKapitana.PocetOsobNejvic)
            return Chyba($"Počet osob na palubě je 1 až {PrihlaskaKapitana.PocetOsobNejvic}.");
        if (v.CisloPlachty?.Trim().Length > 20) return Chyba("Číslo plachty má nejvýš 20 znaků.");
        if (!v.Souhlas) return Chyba(Souhlas.Chybi);
        var (znak, chybaZnaku) = Zapis.UpravZnak(v.PoznavaciZnak);
        if (chybaZnaku is not null) return Chyba(chybaZnaku);

        var zavod = await db.Zavody.FirstAsync(z => z.Id == zavodId, ct);
        if ((Kalendar.ProcNejdePoharove(zavod.Druh) ?? Prihlasky.ProcNejdeNaZavod(zavod.Stav)) is { } zamceno)
            return Chyba(zamceno);
        if (await sprava.PoRozpraveAsync(zavodId, ct)) return Chyba(PrihlaskySprava.PoRozpraveZavreno);

        var druh = v.Druh ?? DruhLodiNaRegatu.Vlastni;
        var osoba = await OsobaAsync(uzivatelId, ct);
        if (osoba is null) return Chyba("V účtu chybí jméno a příjmení. Doplň je v Mém účtu.");

        // ── Loď ──────────────────────────────────────────────────────────
        Lod lod;
        Prihlaska? rocnik;
        var zmenaKapitana = v.ZmenaKapitana;
        // Lidi lodi smí zapínat jen ten, kdo ji vede (a nová loď). Kupec,
        // kdo si loď půjčil, i kormidelník půjčovní lodi starou posádku
        // nevidí: jsou to cizí lidé a jejich telefony (PL5-1).
        var svojePosadka = false;
        if (v.LodId == 0 && v.NovaLod is { } nova)
        {
            if (uprava) return Chyba(NeniCoUpravit);
            if (druh == DruhLodiNaRegatu.ZPujcovny) return Chyba("Loď z půjčovny vyber ze seznamu.");
            var nazev = (nova.Nazev ?? "").Trim();
            if (nazev.Length == 0) return Chyba("Loď musí mít název.");
            if (nazev.Length > 120) return Chyba("Název lodi má nejvýš 120 znaků.");

            var maly = nazev.ToLower();
            var shoda = await db.Lode.Where(l => l.Nazev.ToLower() == maly).OrderBy(l => l.Id)
                .FirstOrDefaultAsync(ct);
            if (shoda is not null && !nova.JinaLod)
                return new Vysledek(null, Shoda: await ShodaAsync(shoda, zavod.SerieId, uzivatelId,
                    $"Není to {shoda.Nazev}, která už v poháru jela?", ct));
            if (shoda?.Nazev == nazev)
                return Chyba($"Loď {nazev} už v poháru je. Jestli jde o jinou, odliš ji v názvu, třeba číslem plachty.");
            if (druh == DruhLodiNaRegatu.PujcenaOdMajitele) return Chyba(PujcenaNeznama);
            if (znak is null) return Chyba(ZnakPovinny);
            if (await RegistraceLodi.ProcNejdeDalsiAsync(db, uzivatelId, ct) is { } strop) return Chyba(strop);
            if (await KategorieAsync(zavod.SerieId, v.Kategorie, ct) is not { } kategorie)
                return Chyba("Vyber kategorii, ve které loď pojede.");

            lod = new Lod { Nazev = nazev, CisloPlachty = Prazdne(nova.CisloPlachty), Majitel = osoba };
            db.Lode.Add(lod);
            db.VazbyKLodim.Add(new VazbaKLodi
            {
                Lod = lod, UzivatelId = uzivatelId, Role = RoleKLodi.Majitel,
                Puvod = PuvodVazby.Registrace, VzniklaV = ted,
            });
            rocnik = new Prihlaska { SerieId = zavod.SerieId, Lod = lod, KategorieId = kategorie };
            PrihlaskyRocniku.Zmen(rocnik, StavPrihlasky.Ceka, ted, uzivatelId, rozhodci: false, vznik: true);
            db.Prihlasky.Add(rocnik);
            zmenaKapitana = null;
            svojePosadka = true;
        }
        else
        {
            var nalez = await db.Lode.Include(l => l.Majitel).FirstOrDefaultAsync(l => l.Id == v.LodId, ct);
            if (nalez is null) return Chyba("Taková loď tu není.");
            lod = nalez;
            rocnik = await db.Prihlasky.FirstOrDefaultAsync(p => p.SerieId == zavod.SerieId && p.LodId == lod.Id, ct);

            if (druh == DruhLodiNaRegatu.ZPujcovny || lod.Pujcovni)
            {
                if (!lod.Pujcovni) return Chyba("Tahle loď není z půjčovny. Přepni na Vlastní.");
                if (druh != DruhLodiNaRegatu.ZPujcovny) return Chyba("Loď je z půjčovny. Přepni na Z půjčovny.");
                if (rocnik?.Stav != StavPrihlasky.Schvalena)
                    return Chyba(PrihlaskaKapitana.ProcNeRocnik(rocnik?.Stav) ?? "Loď z půjčovny teď na regatu nejde.");
                zmenaKapitana = null;
            }
            else
            {
                var vede = lod.Majitel?.UserId == uzivatelId
                           || await db.VazbyKLodim.AnyAsync(x => x.LodId == lod.Id && x.UzivatelId == uzivatelId
                               && (x.Role == RoleKLodi.Majitel || x.Role == RoleKLodi.Kapitan), ct);
                svojePosadka = vede;
                if (vede) zmenaKapitana = null;
                else
                {
                    if (druh == DruhLodiNaRegatu.PujcenaOdMajitele) zmenaKapitana = DuvodZmenyKapitana.Pujceni;
                    if (zmenaKapitana is null)
                        return new Vysledek(null, Shoda: await ShodaAsync(lod, zavod.SerieId, uzivatelId,
                            "Loď v poháru vede někdo jiný. Řekni, proč ji přihlašuješ ty.", ct));
                    if (zmenaKapitana == DuvodZmenyKapitana.Pujceni) druh = DruhLodiNaRegatu.PujcenaOdMajitele;
                    else if (await ZadejKoupiAsync(lod, uzivatelId, ted, ct) is { } chybaKoupe)
                        return Chyba(chybaKoupe);
                }

                if (rocnik is null)
                {
                    // PL11: kategorie z loňska, existuje-li letos.
                    var kategorie = await KategorieAsync(zavod.SerieId, v.Kategorie, ct)
                                    ?? await LonskaKategorieAsync(lod.Id, zavod.SerieId, ct);
                    if (kategorie is null) return Chyba("Vyber kategorii, ve které loď letos pojede.");
                    rocnik = new Prihlaska { SerieId = zavod.SerieId, LodId = lod.Id, KategorieId = kategorie.Value };
                    PrihlaskyRocniku.Zmen(rocnik, StavPrihlasky.Ceka, ted, uzivatelId, rozhodci: false, vznik: true);
                    db.Prihlasky.Add(rocnik);
                }
                else if (rocnik.Stav is not (StavPrihlasky.Ceka or StavPrihlasky.Schvalena))
                    return Chyba(PrihlaskaKapitana.ProcNeRocnik(rocnik.Stav)!);
            }
        }

        // ── Účast ────────────────────────────────────────────────────────
        var ucast = rocnik.Id == 0
            ? null
            : await db.Ucasti.Include(u => u.Clenove)
                .FirstOrDefaultAsync(u => u.ZavodId == zavodId && u.PrihlaskaId == rocnik.Id, ct);
        if (uprava)
        {
            if (ucast is null) return Chyba(NeniCoUpravit);
            if (ucast.Stav is not (StavUcasti.Pozadavek or StavUcasti.KDoplneni or StavUcasti.Prihlasena
                or StavUcasti.Potvrzena))
                return Chyba(NejdeUpravit);
        }
        else if (ucast is not null && Prihlasky.VerejneViditelna(ucast.Stav))
            return Chyba($"Loď {lod.Nazev} už je na regatu přihlášená. Změnu udělej v Upravit.");
        else if (ucast?.Stav == StavUcasti.Pozadavek)
            return Chyba(PrihlaskaKapitana.Ceka);

        // Kategorie a plachta jsou údaje lodi (PL1-3, Změnit údaje lodi).
        var zmenaLodi = false;
        // Údaje cizí lodi (koupě před předáním, půjčená) přihláška nemění.
        if (Prazdne(v.Kategorie) is not null && rocnik.Id != 0 && svojePosadka)
        {
            if (await KategorieAsync(zavod.SerieId, v.Kategorie, ct) is not { } k)
                return Chyba($"Kategorie {v.Kategorie!.Trim()} v ročníku není.");
            if (k != rocnik.KategorieId)
            {
                if (rocnik.Stav != StavPrihlasky.Ceka) return Chyba(KategorieUSchvalene);
                rocnik.KategorieId = k;
                zmenaLodi = true;
            }
        }
        if (v.CisloPlachty is not null && svojePosadka && v.LodId != 0
            && Prazdne(v.CisloPlachty) != lod.CisloPlachty)
        {
            lod.CisloPlachty = Prazdne(v.CisloPlachty);
            zmenaLodi = true;
        }

        // Kapitán na regatu: přihlašující, nebo „Kapitán je někdo jiný“ z lidí lodi.
        var kandidati = svojePosadka && lod.Id != 0
            ? await posadka.KandidatiAsync(lod.Id, ct)
            : new Dictionary<string, PosadkaLodi.Kandidat>();
        var kormidelnik = osoba;
        if (Prazdne(v.Kapitan) is { } klicKapitana && klicKapitana != PosadkaLodi.Ucet(uzivatelId))
        {
            if (!kandidati.TryGetValue(klicKapitana, out var k) || k.UzivatelId is not { } ucetKapitana)
                return Chyba("Kapitánem může být jen někdo s účtem připojený k lodi.");
            kormidelnik = await OsobaAsync(ucetKapitana, ct, k.Jmeno);
            if (kormidelnik is null) return Chyba($"{k.Jmeno} nemá v účtu jméno a příjmení.");
        }
        var zmenaKormidelnika = ucast is not null && ucast.KormidelnikId != kormidelnik.Id;

        // Posádka: přepínače z API-4. Kdo tam není, z posádky na regatu vypadne.
        var jedou = new List<PosadkaLodi.Kandidat>();
        foreach (var klic in (v.Jedou ?? []).Distinct())
        {
            if (!kandidati.TryGetValue(klic, out var k)) continue; // odebraný mezitím: nejede
            if (k.UzivatelId is { } u && u == kormidelnik.UserId) continue;
            if (k.UzivatelId is { } jeho && ucast is not null
                && await new PosadkaNaRegatu(db, cas).KapitanJinde(jeho, zavodId, ucast.Id, ct) is { } jinde)
                return Chyba($"{k.Jmeno}: " + PosadkaNaRegatu.VetaKapitanJinde(jinde));
            jedou.Add(k);
        }

        var na = StavUcasti.Pozadavek;
        if (ucast is null)
        {
            ucast = new Ucast { ZavodId = zavodId, Prihlaska = rocnik, Stav = StavUcasti.Pozadavek };
            db.Ucasti.Add(ucast);
            sprava.Zaznamenej(ucast, null, StavUcasti.Pozadavek, uzivatelId, null, rozhodci: false);
        }
        else
        {
            // Schválená zůstává schválená, dokud se nemění loď ani kapitán (API-2).
            if (Prihlasky.VerejneViditelna(ucast.Stav) && !zmenaLodi && !zmenaKormidelnika) na = ucast.Stav;
            if (na != ucast.Stav)
            {
                sprava.Zaznamenej(ucast, ucast.Stav, na, uzivatelId,
                    uprava && Prihlasky.VerejneViditelna(ucast.Stav)
                        ? (zmenaKormidelnika ? "Kapitán změnil kapitána lodi." : "Kapitán změnil údaje lodi.")
                        : null,
                    rozhodci: false);
                ucast.Stav = na;
            }
        }

        ucast.Kormidelnik = kormidelnik;
        ucast.Druh = druh;
        ucast.ZmenaKapitana = zmenaKapitana;
        ucast.Poznamka = Prazdne(v.Poznamka);
        var jmena = string.Join(", ", jedou.Select(j => j.Jmeno));
        ucast.Posadka = v.Jedou is null ? Prazdne(v.Posadka)
            : jmena.Length == 0 ? null
            : jmena.Length > PrihlaskaKapitana.PosadkaNejvic ? jmena[..PrihlaskaKapitana.PosadkaNejvic] : jmena;
        ucast.PocetOsob = v.PocetOsob ?? (v.Jedou is null ? ucast.PocetOsob : 1 + jedou.Count);
        ucast.KontaktEmail = await db.Uzivatele.Where(u => u.Id == uzivatelId).Select(u => u.Email).FirstAsync(ct);
        ucast.KontaktTelefon = osoba.Id == 0
            ? null
            : await db.Set<KontaktOsoby>().Where(k => k.OsobaId == osoba.Id)
                .OrderByDescending(k => k.ZadanoV).Select(k => k.Telefon).FirstOrDefaultAsync(ct);
        if (na == StavUcasti.Pozadavek) ucast.PodanoV = ted;
        ucast.SouhlasV = ted;
        ucast.SouhlasVerze = Souhlas.Verze;
        if (znak is not null && svojePosadka) lod.PoznavaciZnak = znak;
        ucast.PoznavaciZnak = znak ?? ucast.PoznavaciZnak ?? lod.PoznavaciZnak;

        if (v.Jedou is not null)
        {
            var nechat = jedou.Select(j => j.Klic).ToHashSet();
            foreach (var c in ucast.Clenove.ToList())
                if (!nechat.Contains(c.UzivatelId is { } u ? PosadkaLodi.Ucet(u) : PosadkaLodi.Jmenem(c.Jmeno)))
                    db.ClenovePosadky.Remove(c);
            var maji = ucast.Clenove
                .Select(c => c.UzivatelId is { } u ? PosadkaLodi.Ucet(u) : PosadkaLodi.Jmenem(c.Jmeno)).ToHashSet();
            foreach (var j in jedou.Where(j => !maji.Contains(j.Klic)))
                ucast.Clenove.Add(new ClenPosadky
                {
                    Jmeno = j.Jmeno.Length > PosadkaNaRegatu.JmenoNejvic ? j.Jmeno[..PosadkaNaRegatu.JmenoNejvic] : j.Jmeno,
                    UzivatelId = j.UzivatelId,
                    Puvod = PuvodClena.Prihlaska,
                    ZapsanoV = ted,
                    ZapsalId = uzivatelId,
                });
        }

        await db.SaveChangesAsync(ct);

        if (kormidelnik.UserId is { } kapitan)
            await new PosadkaNaRegatu(db, cas).VyradZJinychAsync(kapitan, zavodId, ucast.Id, ct);
        return new Vysledek(ucast.Id);
    }

    /// <summary>
    /// <b>Koupě</b> (PL5, PO8): žádost o převzetí lodi, kterou rozhodčí
    /// potvrdí schválením přihlášky. Zvláštní úkon předání se nestaví.
    /// </summary>
    private async Task<string?> ZadejKoupiAsync(Lod lod, Guid uzivatelId, DateTimeOffset ted, CancellationToken ct)
    {
        var drivejsi = await db.Naroky
            .Where(n => n.LodId == lod.Id && n.UzivatelId == uzivatelId && n.Prevzeti)
            .OrderByDescending(n => n.Id).FirstOrDefaultAsync(ct);
        if (drivejsi is { RozhodnutoV: null }) return null; // už žádá; úprava přihlášky nic nepřidá
        if (drivejsi is { Prijat: false, VracenoV: null }) return PrevzetiLodi.Zamitnuto;
        if (await RegistraceLodi.ProcNejdeDalsiAsync(db, uzivatelId, ct) is { } strop) return strop;
        db.Naroky.Add(new NarokNaLod
        {
            LodId = lod.Id, UzivatelId = uzivatelId, PodanV = ted, Prevzeti = true,
            Poznamka = "Koupě z přihlášky na regatu.",
        });
        return null;
    }

    private async Task<ShodaLodiDto> ShodaAsync(Lod lod, int serieId, Guid ja, string veta, CancellationToken ct)
    {
        var kategorie = await db.Prihlasky.Where(p => p.LodId == lod.Id)
            .OrderByDescending(p => p.SerieId == serieId).ThenByDescending(p => p.Serie!.Rok)
            .Select(p => p.Kategorie!.Nazev).FirstOrDefaultAsync(ct);
        var vedouci = await db.VazbyKLodim
            .Where(x => x.LodId == lod.Id && (x.Role == RoleKLodi.Kapitan || x.Role == RoleKLodi.Majitel))
            .OrderBy(x => x.Role)
            .Select(x => new
            {
                x.UzivatelId,
                Jmeno = db.Osoby.Where(o => o.UserId == x.UzivatelId).Select(o => o.Jmeno + " " + o.Prijmeni)
                    .FirstOrDefault() ?? x.Uzivatel!.Zobrazovane,
            })
            .ToListAsync(ct);
        var majitel = lod.Majitel is { } m ? $"{m.Jmeno} {m.Prijmeni}" : null;
        var vedeJa = vedouci.Any(x => x.UzivatelId == ja) || lod.Majitel?.UserId == ja;
        var kapitan = vedouci.FirstOrDefault()?.Jmeno ?? (lod.Pujcovni ? null : majitel);
        return new ShodaLodiDto(veta, lod.Id, lod.Nazev, lod.CisloPlachty, kategorie, kapitan,
            !vedeJa && !lod.Pujcovni && kapitan is not null);
    }

    /// <summary>Osoba účtu; když žádnou nemá, založí se ze jména účtu.</summary>
    private async Task<Osoba?> OsobaAsync(Guid uzivatelId, CancellationToken ct, string? jmeno = null)
    {
        var osoba = await db.Osoby.FirstOrDefaultAsync(o => o.UserId == uzivatelId, ct);
        if (osoba is not null) return osoba;
        var cele = (jmeno ?? await db.Uzivatele.Where(u => u.Id == uzivatelId)
            .Select(u => u.Zobrazovane).FirstOrDefaultAsync(ct) ?? "").Trim();
        var mezera = cele.LastIndexOf(' ');
        if (mezera <= 0) return null;
        var j = cele[..mezera].Trim();
        var p = cele[(mezera + 1)..].Trim();
        osoba = new Osoba { Jmeno = j.Length > 80 ? j[..80] : j, Prijmeni = p.Length > 80 ? p[..80] : p, UserId = uzivatelId };
        db.Osoby.Add(osoba);
        return osoba;
    }

    private async Task<int?> KategorieAsync(int serieId, string? nazev, CancellationToken ct)
    {
        if (Prazdne(nazev) is not { } n) return null;
        return await db.Kategorie.Where(k => k.SerieId == serieId && k.Nazev == n)
            .Select(k => (int?)k.Id).FirstOrDefaultAsync(ct);
    }

    private async Task<int?> LonskaKategorieAsync(int lodId, int serieId, CancellationToken ct)
    {
        var nazev = await db.Prihlasky.Where(p => p.LodId == lodId && p.SerieId != serieId)
            .OrderByDescending(p => p.Serie!.Rok).Select(p => p.Kategorie!.Nazev).FirstOrDefaultAsync(ct);
        return nazev is null ? null : await KategorieAsync(serieId, nazev, ct);
    }

    private static Vysledek Chyba(string chyba) => new(null, chyba);

    private static string? Prazdne(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
