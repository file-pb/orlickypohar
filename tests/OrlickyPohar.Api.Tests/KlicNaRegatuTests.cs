using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>Kdy klíč na regatu platí — bez databáze.</summary>
public class KlicNaRegatuCisteTests
{
    [Fact]
    public void Klic_na_regatu_plati_od_prazske_pulnoci_do_poledne_po_regate()
    {
        // Letní čas: +02:00.
        Assert.Equal(new DateTimeOffset(2027, 8, 13, 22, 0, 0, TimeSpan.Zero),
            KliceSprava.ZacatekKliceNaRegatu(new DateOnly(2027, 8, 14)));
        Assert.Equal(new DateTimeOffset(2027, 8, 16, 10, 0, 0, TimeSpan.Zero),
            KliceSprava.KonecKliceNaRegatu(new DateOnly(2027, 8, 15)));
    }

    [Fact]
    public void Klic_na_regatu_po_konci_neplati_staly_plati_dal()
    {
        var konec = new DateTimeOffset(2027, 8, 16, 10, 0, 0, TimeSpan.Zero);
        var naRegatu = new KlicLodi { Otisk = "x", PlatiDo = konec };
        var staly = new KlicLodi { Otisk = "y" };

        Assert.True(naRegatu.PlatnyV(konec.AddMinutes(-1)));
        Assert.False(naRegatu.PlatnyV(konec));
        Assert.True(staly.PlatnyV(konec.AddYears(1)));
    }
}

/// <summary>
/// QR na regatu (konzilium posádky na regatu, ZÁVĚR bod 2; ergonomie,
/// krok 3): vydá ho jen majitel nebo kapitán, jen na regatu, kterou loď
/// jede, a klíč z něj po regatě zanikne.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class KlicNaRegatuTests(PostgresFixture fixture)
{
    private sealed class Hodiny(DateTimeOffset ted) : TimeProvider
    {
        public DateTimeOffset Ted { get; set; } = ted;
        public override DateTimeOffset GetUtcNow() => Ted;
    }

    private sealed record Pole(Guid Kapitan, Guid Posadka, int LodId, int ZavodId, int CiziZavodId, DateOnly Den);

    private async Task<(HttpClient Klient, Guid Id)> UcetAsync(string kdo)
    {
        var subjekt = $"{kdo}-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, kdo, $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var id = await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync();
        return (klient, id);
    }

    private async Task<Pole> PoleAsync(AppDbContext db, Guid? kapitanId = null, Guid? posadkaId = null)
    {
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var den = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(7);

        var kapitan = kapitanId is { } k ? await db.Uzivatele.SingleAsync(u => u.Id == k)
            : new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Kapitán B" };
        var posadka = posadkaId is { } p ? await db.Uzivatele.SingleAsync(u => u.Id == p)
            : new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Posádka B" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = $"B{znacka}" };
        if (kapitanId is null) db.Uzivatele.Add(kapitan);
        if (posadkaId is null) db.Uzivatele.Add(posadka);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var lod = new Lod { Nazev = $"LOĎ B {znacka}", CisloPlachty = $"CZE {znacka[..5]}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        await db.SaveChangesAsync();
        db.VazbyKLodim.AddRange(
            new VazbaKLodi { LodId = lod.Id, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan },
            new VazbaKLodi { LodId = lod.Id, UzivatelId = posadka.Id, Role = RoleKLodi.Posadka });

        var serie = new Serie { Slug = $"regatovy-{znacka}", Nazev = "Klíč na regatu", Rok = den.Year };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();
        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"fxck-{znacka}", Nazev = "FxCK Cancer", Datum = den, DatumKonce = den.AddDays(1),
        };
        var cizi = new Zavod { SerieId = serie.Id, Slug = $"cizi-{znacka}", Nazev = "Cizí regata", Datum = den };
        db.Zavody.AddRange(zavod, cizi);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska
        {
            SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena,
        };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id });
        await db.SaveChangesAsync();

        return new Pole(kapitan.Id, posadka.Id, lod.Id, zavod.Id, cizi.Id, den);
    }

    private (AppDbContext Db, KliceSprava Klice, Hodiny Hodiny) Sluzby()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hodiny = new Hodiny(DateTimeOffset.UtcNow);
        return (db, new KliceSprava(db, hodiny), hodiny);
    }

    [Fact]
    public async Task Regaty_pro_qr_jsou_jen_ty_ktere_lod_jede()
    {
        var (db, klice, _) = Sluzby();
        var pole = await PoleAsync(db);

        var regaty = await klice.RegatyProKlicAsync(pole.LodId, default);

        var r = Assert.Single(regaty);
        Assert.Equal(pole.ZavodId, r.ZavodId);
        Assert.Equal(pole.Den.AddDays(1), r.DatumKonce);
    }

    [Fact]
    public async Task Klic_z_qr_na_regatu_nese_regatu_a_plati_jen_po_jeji_dobu()
    {
        var (db, klice, hodiny) = Sluzby();
        var pole = await PoleAsync(db);
        var regata = (await klice.RegatyProKlicAsync(pole.LodId, default)).Single();

        var p = await klice.PozviAsync(pole.LodId, pole.Kapitan, "Petr", default, regata);
        Assert.Equal("FxCK Cancer", p.Regata);
        Assert.Equal(pole.Den.AddDays(1), p.RegataDo);

        var (nahled, _) = await klice.NahledAsync(p.Kod, default);
        Assert.Equal(pole.ZavodId, nahled!.ZavodId);

        var (u, duvod) = await klice.ZkusUplatnitAsync(p.KratkyKod, default);
        Assert.Null(duvod);
        Assert.Equal(pole.ZavodId, u!.ZavodId);
        Assert.Equal(KliceSprava.ZacatekKliceNaRegatu(pole.Den), u.PlatiOd);
        Assert.Equal(KliceSprava.KonecKliceNaRegatu(pole.Den.AddDays(1)), u.PlatiDo);

        // Během regaty klíč platí, po ní zanikne a z výpisu kapitána zmizí.
        hodiny.Ted = u.PlatiDo!.Value.AddHours(-1);
        Assert.NotNull(await klice.OverAsync(u.Klic, default));
        Assert.Contains(await klice.SeznamAsync(pole.LodId, default), k => k.Regata == "FxCK Cancer");

        hodiny.Ted = u.PlatiDo.Value;
        Assert.Null(await klice.OverAsync(u.Klic, default));
        Assert.DoesNotContain(await klice.SeznamAsync(pole.LodId, default), k => k.ZavodId == pole.ZavodId);
    }

    [Fact]
    public async Task Pozvanka_na_regatu_neprezije_regatu()
    {
        var (db, klice, hodiny) = Sluzby();
        var pole = await PoleAsync(db);
        var regata = (await klice.RegatyProKlicAsync(pole.LodId, default)).Single();
        // Druhý den regaty večer: 48 hodin by přesáhlo konec regaty.
        hodiny.Ted = KliceSprava.ZacatekKliceNaRegatu(pole.Den.AddDays(1)).AddHours(20);

        var p = await klice.PozviAsync(pole.LodId, pole.Kapitan, null, default, regata);

        Assert.Equal(KliceSprava.KonecKliceNaRegatu(pole.Den.AddDays(1)), p.PlatiDo);
    }

    /// <summary>
    /// Druhá loď na téže regatě, kterou kormidluje osoba s účtem
    /// <paramref name="kapitan"/> — „kapitán jiné lodi".
    /// </summary>
    private static async Task<int> LodAAsync(AppDbContext db, Pole pole, Guid kapitan)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var osoba = await db.Osoby.FirstOrDefaultAsync(o => o.UserId == kapitan)
            ?? db.Osoby.Add(new Osoba { Jmeno = "Kapitán", Prijmeni = $"A{znacka}", UserId = kapitan }).Entity;
        await db.SaveChangesAsync();
        var lod = new Lod { Nazev = $"LOĎ A {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        await db.SaveChangesAsync();
        var zavod = await db.Zavody.SingleAsync(z => z.Id == pole.ZavodId);
        var kategorie = await db.Kategorie.FirstAsync(k => k.SerieId == zavod.SerieId);
        var prihlaska = new Prihlaska
        {
            SerieId = zavod.SerieId, LodId = lod.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena,
        };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        var ucast = new Ucast
        {
            ZavodId = pole.ZavodId, PrihlaskaId = prihlaska.Id, Stav = StavUcasti.Prihlasena, KormidelnikId = osoba.Id,
        };
        db.Ucasti.Add(ucast);
        await db.SaveChangesAsync();
        return ucast.Id;
    }

    private static async Task<Guid> UcetBezTokenuAsync(AppDbContext db)
    {
        var u = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Petr Host" };
        db.Uzivatele.Add(u);
        await db.SaveChangesAsync();
        return u.Id;
    }

    [Fact]
    public async Task Sken_qr_na_regatu_s_uctem_zapise_drzitele_i_clena_posadky()
    {
        var (db, klice, _) = Sluzby();
        var pole = await PoleAsync(db);
        var host = await UcetBezTokenuAsync(db);
        var regata = (await klice.RegatyProKlicAsync(pole.LodId, default)).Single();
        var p = await klice.PozviAsync(pole.LodId, pole.Kapitan, null, default, regata);

        var (u, duvod) = await klice.ZkusUplatnitAsync(p.Kod, default, host);

        Assert.Null(duvod);
        var klic = await db.Klice.AsNoTracking().SingleAsync(k => k.ZavodId == pole.ZavodId && k.LodId == pole.LodId);
        Assert.Equal(host, klic.DrzitelUcetId);
        var clen = await db.ClenovePosadky.AsNoTracking().SingleAsync(c => c.UzivatelId == host);
        Assert.Equal("Petr Host", clen.Jmeno);
        Assert.Equal(PuvodClena.QrNaRegatu, clen.Puvod);
    }

    [Fact]
    public async Task Kapitan_jine_lodi_te_regaty_se_do_posadky_nepridava_a_pozvanka_zustane()
    {
        var (db, klice, _) = Sluzby();
        var pole = await PoleAsync(db);
        var kapitanA = await UcetBezTokenuAsync(db);
        await LodAAsync(db, pole, kapitanA);
        var regata = (await klice.RegatyProKlicAsync(pole.LodId, default)).Single();
        var p = await klice.PozviAsync(pole.LodId, pole.Kapitan, "Jarda", default, regata);

        var (u, duvod) = await klice.ZkusUplatnitAsync(p.Kod, default, kapitanA);

        Assert.Null(u);
        Assert.Equal(DuvodPozvanky.KapitanJinde, duvod);
        Assert.Null((await db.Pozvanky.AsNoTracking().SingleAsync(x => x.Id == p.Id)).UplatnenaV);
        // Telefon bez účtu tutéž pozvánku uplatní: jméno se s nikým nepáruje.
        var (u2, d2) = await klice.ZkusUplatnitAsync(p.Kod, default);
        Assert.Null(d2);
        Assert.NotNull(u2);
    }

    [Fact]
    public async Task Konflikt_roli_vidi_sprava_a_prihlaska_kapitana_ho_z_posadky_vyradi()
    {
        var (db, _, _) = Sluzby();
        var pole = await PoleAsync(db);
        var kapitanA = await UcetBezTokenuAsync(db);
        var ucastA = await LodAAsync(db, pole, kapitanA);
        var ucastB = await db.Ucasti.Where(u => u.ZavodId == pole.ZavodId && u.Prihlaska!.LodId == pole.LodId)
            .Select(u => u.Id).SingleAsync();
        var posadka = new PosadkaNaRegatu(db, TimeProvider.System);
        // Do posádky B se dostal dřív, než loď A přihlásil (třeba zapsal pořadatel).
        await posadka.PridejAsync(ucastB, "Kapitán A", kapitanA, PuvodClena.Poradatel, null, default);

        var konflikty = await posadka.KonfliktyAsync(pole.ZavodId, default);
        var k = Assert.Single(konflikty[ucastB]);
        Assert.Contains("kapitánem lodi LOĎ A", k.Veta);

        var odkud = await posadka.VyradZJinychAsync(kapitanA, pole.ZavodId, ucastA, default);
        Assert.Single(odkud);
        Assert.Empty(await posadka.KonfliktyAsync(pole.ZavodId, default));
    }

    [Fact]
    public async Task Uplatneni_z_appky_s_uctem_zna_drzitele_telefonu()
    {
        var (host, hostId) = await UcetAsync("host");
        var (db, klice, _) = Sluzby();
        var pole = await PoleAsync(db);
        var p = await klice.PozviAsync(pole.LodId, pole.Kapitan, null, default);

        var odpoved = await host.PostAsJsonAsync("/klice/uplatnit", new { kod = p.Kod });

        odpoved.EnsureSuccessStatusCode();
        var klic = await db.Klice.AsNoTracking().SingleAsync(k => k.LodId == pole.LodId);
        Assert.Equal(hostId, klic.DrzitelUcetId);
    }

    [Fact]
    public async Task Qr_na_regatu_vyda_jen_kapitan_a_jen_na_regatu_kterou_lod_jede()
    {
        var (kapitan, kapitanId) = await UcetAsync("kapitan");
        var (posadka, posadkaId) = await UcetAsync("posadka");
        var (db, _, _) = Sluzby();
        var pole = await PoleAsync(db, kapitanId, posadkaId);

        var ok = await kapitan.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { zavodId = pole.ZavodId });
        Assert.Equal(System.Net.HttpStatusCode.Created, ok.StatusCode);

        var cizi = await kapitan.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { zavodId = pole.CiziZavodId });
        Assert.Equal(System.Net.HttpStatusCode.Conflict, cizi.StatusCode);

        var zPosadky = await posadka.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { zavodId = pole.ZavodId });
        Assert.Equal(System.Net.HttpStatusCode.Forbidden, zPosadky.StatusCode);

        // Stálou pozvánku vydá posádka dál.
        var stala = await posadka.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { jmeno = "Jarda" });
        Assert.Equal(System.Net.HttpStatusCode.Created, stala.StatusCode);
    }

    [Fact]
    public async Task Qr_na_regatu_od_stolu_vyda_poradatel_te_regaty_jen_pro_lod_ktera_ji_jede()
    {
        var (poradatel, poradatelId) = await UcetAsync("poradatel");
        var (posadka, posadkaId) = await UcetAsync("posadka");
        var (db, _, _) = Sluzby();
        var pole = await PoleAsync(db, null, posadkaId);
        var zavod = await db.Zavody.Include(z => z.Serie).SingleAsync(z => z.Id == pole.ZavodId);
        var cizi = await db.Zavody.SingleAsync(z => z.Id == pole.CiziZavodId);
        db.Opravneni.Add(new Opravneni
        {
            UzivatelId = poradatelId, Role = Role.Organizator, SerieId = zavod.SerieId, ZavodId = zavod.Id,
            UdelenoV = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync();
        var cesta = $"/sprava/serie/{zavod.Serie!.Slug}/zastavky/{zavod.Slug}/klice/qr-na-regatu";

        var ok = await poradatel.PostAsJsonAsync(cesta, new { lodId = pole.LodId, jmeno = "Jarda" });
        Assert.Equal(System.Net.HttpStatusCode.Created, ok.StatusCode);
        var p = await ok.Content.ReadFromJsonAsync<PozvankaDto>();
        Assert.Equal(pole.ZavodId, p!.ZavodId);

        // Na cizí regatě pořadatel téhle práva nemá.
        var jinde = await poradatel.PostAsJsonAsync(
            $"/sprava/serie/{zavod.Serie.Slug}/zastavky/{cizi.Slug}/klice/qr-na-regatu", new { lodId = pole.LodId });
        Assert.Equal(System.Net.HttpStatusCode.Forbidden, jinde.StatusCode);

        // Posádka lodi to od stolu nevydá.
        var zPosadky = await posadka.PostAsJsonAsync(cesta, new { lodId = pole.LodId });
        Assert.Equal(System.Net.HttpStatusCode.Forbidden, zPosadky.StatusCode);

        // Loď, která jede jinou regatu, QR na tuhle nedostane.
        var jinaLod = await PoleAsync(db);
        var nejede = await poradatel.PostAsJsonAsync(cesta, new { lodId = jinaLod.LodId });
        Assert.Equal(System.Net.HttpStatusCode.Conflict, nejede.StatusCode);
    }

    /// <summary>
    /// <b>Klíč natrvalo odebírá kapitán, rozhodčí nebo správce — pořadatel
    /// regaty jen odepíná</b> (Filip, 10. 12. 2026). Odebrání platí pro loď
    /// napořád, právo pořadatele jen pro jednu regatu.
    /// </summary>
    [Theory]
    [InlineData("poradatel", System.Net.HttpStatusCode.Forbidden)]
    [InlineData("rozhodci", System.Net.HttpStatusCode.NoContent)]
    [InlineData("spravce", System.Net.HttpStatusCode.NoContent)]
    public async Task Klic_natrvalo_neodebere_poradatel_jen_rozhodci_a_spravce(
        string kdo, System.Net.HttpStatusCode cekam)
    {
        var (klient, ucetId) = await UcetAsync(kdo);
        var (db, _, _) = Sluzby();
        var pole = await PoleAsync(db);
        var zavod = await db.Zavody.Include(z => z.Serie).SingleAsync(z => z.Id == pole.ZavodId);
        db.Opravneni.Add(new Opravneni
        {
            UzivatelId = ucetId,
            Role = kdo switch { "poradatel" => Role.Organizator, "rozhodci" => Role.Rozhodci, _ => Role.Spravce },
            SerieId = zavod.SerieId,
            ZavodId = kdo == "poradatel" ? zavod.Id : null,
            UdelenoV = DateTimeOffset.UtcNow,
        });
        var klic = new KlicLodi
        {
            LodId = pole.LodId, Otisk = $"otisk-{Guid.NewGuid():N}", Jmeno = "Telefon v autě",
            VydalUcetId = pole.Kapitan, VydanV = DateTimeOffset.UtcNow,
        };
        db.Klice.Add(klic);
        await db.SaveChangesAsync();
        var zaklad = $"/sprava/serie/{zavod.Serie!.Slug}/zastavky/{zavod.Slug}/klice/{klic.Id}";

        var odpoved = await klient.DeleteAsync(zaklad);
        Assert.Equal(cekam, odpoved.StatusCode);

        await using var scope = fixture.Services.CreateAsyncScope();
        var kontrola = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var odebran = await kontrola.Klice.Where(k => k.Id == klic.Id).Select(k => k.OdebranV).SingleAsync();
        Assert.Equal(cekam == System.Net.HttpStatusCode.NoContent, odebran is not null);

        // Odepnout pořadatel dál smí — to je jeho cesta pro telefon v autě.
        if (kdo == "poradatel")
        {
            var odepni = await klient.PostAsJsonAsync($"{zaklad}/sledovani", new { sleduje = false });
            Assert.Equal(System.Net.HttpStatusCode.NoContent, odepni.StatusCode);
        }
    }
}
