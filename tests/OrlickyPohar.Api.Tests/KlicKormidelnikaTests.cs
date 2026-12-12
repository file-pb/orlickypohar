using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Klíč kormidelníka</b> (konzilium půjčovní lodi, ZAVER bod 2;
/// 9-rizika, kolo 2): QR na regatu od stolu k půjčovní lodi smí posádce
/// vydat další — ve čtyřech mezích. Každá mez má vlastní test se sabotáží:
/// rozbije se to, co mez hlídá, a vydání musí dál neprojít. K tomu
/// pravidlo 2b a loď bez značky, u které se nemění nic.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class KlicKormidelnikaTests(PostgresFixture fixture)
{
    private sealed class Hodiny(DateTimeOffset ted) : TimeProvider
    {
        public DateTimeOffset Ted { get; set; } = ted;
        public override DateTimeOffset GetUtcNow() => Ted;
    }

    private sealed record Svet(
        HttpClient Stul, Guid StulId, string Cesta, int LodId, int ZavodId, int UcastId, int SerieId);

    private async Task<T> VeScope<T>(Func<AppDbContext, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    /// <summary>
    /// Regata dnes a zítra, loď na ní zapsaná, pořadatel u stolu.
    /// <paramref name="pujcovni"/> dá lodi značku rovnou v datech — u nové
    /// lodi není co uklízet.
    /// </summary>
    private async Task<Svet> SvetAsync(bool pujcovni = true, int? pocetOsob = 3)
    {
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var subjekt = $"stul-{znacka}";
        var stul = fixture.KlientJako(subjekt, "Pořadatel u stolu", $"{subjekt}@example.test");
        (await stul.GetAsync("/ja")).EnsureSuccessStatusCode();
        var dnes = Praha.Den(DateTimeOffset.UtcNow);

        return await VeScope(async db =>
        {
            var stulId = await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync();
            var majitel = new Osoba { Jmeno = $"Půjčovna {znacka}", Prijmeni = "" };
            var kormidelnik = new Osoba { Jmeno = "Petr", Prijmeni = $"Kormidelník{znacka}" };
            db.Osoby.AddRange(majitel, kormidelnik);
            await db.SaveChangesAsync();
            var lod = new Lod
            {
                Nazev = $"Ťuk {znacka}", CisloPlachty = $"CZE {znacka[..5]}", MajitelId = majitel.Id,
                Pujcovni = pujcovni,
            };
            db.Lode.Add(lod);
            var serie = new Serie { Slug = $"kormidelnik-{znacka}", Nazev = "Klíč kormidelníka", Rok = dnes.Year };
            db.Serie.Add(serie);
            await db.SaveChangesAsync();
            var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
            db.Kategorie.Add(kategorie);
            var zavod = new Zavod
            {
                SerieId = serie.Id, Slug = $"izolepa-{znacka}", Nazev = "Izolepa", Datum = dnes, DatumKonce = dnes.AddDays(1),
            };
            db.Zavody.Add(zavod);
            await db.SaveChangesAsync();
            var prihlaska = new Prihlaska
            {
                SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena,
            };
            db.Prihlasky.Add(prihlaska);
            await db.SaveChangesAsync();
            var ucast = new Ucast
            {
                ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id, KormidelnikId = kormidelnik.Id, PocetOsob = pocetOsob,
            };
            db.Ucasti.Add(ucast);
            db.Opravneni.Add(new Opravneni
            {
                UzivatelId = stulId, Role = Role.Organizator, SerieId = serie.Id, ZavodId = zavod.Id,
                UdelenoV = DateTimeOffset.UtcNow,
            });
            await db.SaveChangesAsync();
            return new Svet(stul, stulId, $"/sprava/serie/{serie.Slug}/zastavky/{zavod.Slug}/klice/qr-na-regatu",
                lod.Id, zavod.Id, ucast.Id, serie.Id);
        });
    }

    private static async Task<PozvankaDto> OdStoluAsync(Svet s, string? jmeno = null)
    {
        var odpoved = await s.Stul.PostAsJsonAsync(s.Cesta, new { lodId = s.LodId, jmeno });
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);
        return (await odpoved.Content.ReadFromJsonAsync<PozvankaDto>())!;
    }

    private static async Task<PozvankaDto> DocasnyAsync(Svet s, string? jmeno = null)
    {
        var odpoved = await s.Stul.PostAsJsonAsync(s.Cesta, new { lodId = s.LodId, jmeno, docasnyKapitan = true });
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);
        return (await odpoved.Content.ReadFromJsonAsync<PozvankaDto>())!;
    }

    /// <summary>Účet bez jediného oprávnění — přihlášený, ale k regatě nic nesmí.</summary>
    private async Task<(HttpClient Klient, Guid Id)> UcetBezPravAsync(string predpona)
    {
        var subjekt = $"{predpona}-{Guid.NewGuid():N}"[..30];
        var klient = fixture.KlientJako(subjekt, "Bez práv", $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        var id = await VeScope(db => db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync());
        return (klient, id);
    }

    private async Task<(UplatneniDto Klic, HttpClient Telefon)> UplatniAsync(string kod)
    {
        var odpoved = await fixture.CreateClient().PostAsJsonAsync("/klice/uplatnit", new { kod });
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
        var klic = (await odpoved.Content.ReadFromJsonAsync<UplatneniDto>())!;
        var telefon = fixture.CreateClient();
        telefon.DefaultRequestHeaders.Add(KliceSprava.Hlavicka, klic.Klic);
        return (klic, telefon);
    }

    private static Task<HttpResponseMessage> VydejAsync(HttpClient telefon, string? jmeno = null) =>
        telefon.PostAsJsonAsync("/klice/qr-na-regatu", new { jmeno });

    /// <summary>Klíč kormidelníka u telefonu: QR od stolu, naskenované.</summary>
    private async Task<(UplatneniDto Klic, HttpClient Telefon)> KormidelnikAsync(Svet s)
    {
        var p = await OdStoluAsync(s, "Petr");
        Assert.True(p.Kormidelnik);
        return await UplatniAsync(p.Kod);
    }

    private Task<KlicLodi> KlicAsync(UplatneniDto k) => VeScope(db =>
        db.Klice.AsNoTracking().SingleAsync(x => x.LodId == k.LodId && x.Jmeno == k.Jmeno && x.VydanV != default
            && x.Otisk == Otisk(k.Klic)));

    private static string Otisk(string tajemstvi) =>
        Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(tajemstvi)));

    [Fact]
    public async Task Od_stolu_klic_kormidelnika_vyda_posadce_qr_na_tutez_regatu_a_rekne_kolik_zbyva()
    {
        var s = await SvetAsync();
        var (kormidelnik, telefon) = await KormidelnikAsync(s);

        var stav = (await telefon.GetFromJsonAsync<StavKormidelnikaDto>("/klice/qr-na-regatu"))!;
        Assert.True(stav.Smi);
        Assert.Equal(3, stav.Strop);
        Assert.Equal(2, stav.Zbyva);
        Assert.Equal(kormidelnik.PlatiDo, stav.VydavatDo);

        var odpoved = await VydejAsync(telefon, "Jana");
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);
        var vydana = (await odpoved.Content.ReadFromJsonAsync<PozvankaKormidelnikaDto>())!;
        Assert.Equal(1, vydana.Zbyva);
        Assert.Equal(s.ZavodId, vydana.Pozvanka.ZavodId);
        Assert.False(vydana.Pozvanka.Kormidelnik);

        var (posadka, _) = await UplatniAsync(vydana.Pozvanka.Kod);
        Assert.Equal(s.ZavodId, posadka.ZavodId);
        Assert.Equal(kormidelnik.PlatiDo, posadka.PlatiDo);

        // Appka z uplatnění pozná půjčovní loď, klíč kormidelníka a adresu
        // výsledků — kvůli řádku po konci regaty.
        Assert.True(kormidelnik.Pujcovni);
        Assert.True(kormidelnik.Kormidelnik);
        Assert.True(posadka.Pujcovni);
        Assert.False(posadka.Kormidelnik);
        Assert.StartsWith("kormidelnik-", posadka.SerieSlug);
        Assert.StartsWith("izolepa-", posadka.ZavodSlug);

        // Za klíčem posádky stojí účet, který vydal klíč kormidelníka.
        var rodic = await KlicAsync(kormidelnik);
        var dite = await KlicAsync(posadka);
        Assert.True(rodic.Kormidelnik);
        Assert.False(dite.Kormidelnik);
        Assert.Equal(rodic.Id, dite.VydalKlicId);
        Assert.Equal(s.StulId, dite.VydalUcetId);
    }

    /// <summary>Mez 1: klíč, který vydal kormidelník, dál nevydává — ani s podvrženým příznakem.</summary>
    [Fact]
    public async Task Mez1_klic_od_kormidelnika_dal_nevydava()
    {
        var s = await SvetAsync();
        var (_, telefon) = await KormidelnikAsync(s);
        var vydana = (await (await VydejAsync(telefon)).Content.ReadFromJsonAsync<PozvankaKormidelnikaDto>())!;
        var (posadka, telefonPosadky) = await UplatniAsync(vydana.Pozvanka.Kod);

        Assert.Equal(HttpStatusCode.Forbidden, (await VydejAsync(telefonPosadky)).StatusCode);
        Assert.False((await telefonPosadky.GetFromJsonAsync<StavKormidelnikaDto>("/klice/qr-na-regatu"))!.Smi);

        // Sabotáž: příznak kormidelníka podvržený klíči z druhého kolena.
        await VeScope(db => db.Klice.Where(k => k.Otisk == Otisk(posadka.Klic))
            .ExecuteUpdateAsync(x => x.SetProperty(k => k.Kormidelnik, true)));
        Assert.Equal(HttpStatusCode.Forbidden, (await VydejAsync(telefonPosadky)).StatusCode);
    }

    /// <summary>
    /// Mez 2: klíč posádky dědí konec klíče kormidelníka, ne regaty. Sabotáž:
    /// klíč kormidelníka se zkrátí — posádka ho nepřežije.
    /// </summary>
    [Fact]
    public async Task Mez2_klic_posadky_nepreziji_klic_kormidelnika()
    {
        var s = await SvetAsync();
        var (kormidelnik, telefon) = await KormidelnikAsync(s);
        var zkraceno = DateTimeOffset.UtcNow.AddHours(3);
        zkraceno = new DateTimeOffset(zkraceno.Ticks - zkraceno.Ticks % TimeSpan.TicksPerSecond, TimeSpan.Zero);
        await VeScope(db => db.Klice.Where(k => k.Otisk == Otisk(kormidelnik.Klic))
            .ExecuteUpdateAsync(x => x.SetProperty(k => k.PlatiDo, zkraceno)));

        var vydana = (await (await VydejAsync(telefon)).Content.ReadFromJsonAsync<PozvankaKormidelnikaDto>())!;
        Assert.Equal(zkraceno, vydana.VydavatDo);
        Assert.True(vydana.Pozvanka.PlatiDo <= zkraceno);
        var (posadka, _) = await UplatniAsync(vydana.Pozvanka.Kod);

        Assert.Equal(s.ZavodId, posadka.ZavodId);
        Assert.Equal(zkraceno, posadka.PlatiDo);
    }

    /// <summary>
    /// Mez 3: strop na účast. Počítá se klíč od stolu i nevyužité QR; bez
    /// počtu osob platí výchozí strop.
    /// </summary>
    [Fact]
    public async Task Mez3_strop_poctu_klicu_na_ucast()
    {
        var s = await SvetAsync(pocetOsob: 2);
        var (_, telefon) = await KormidelnikAsync(s);

        // Klíč kormidelníka je první ze dvou; druhé QR ještě nikdo nenaskenoval.
        Assert.Equal(HttpStatusCode.Created, (await VydejAsync(telefon)).StatusCode);
        var plno = await VydejAsync(telefon);
        Assert.Equal(HttpStatusCode.Conflict, plno.StatusCode);
        var stav = (await plno.Content.ReadFromJsonAsync<StavKormidelnikaDto>())!;
        Assert.Equal(0, stav.Zbyva);
        Assert.NotNull(stav.Chyba);

        // Sabotáž: strop zvednutý v přihlášce — teprve pak projde další.
        await VeScope(db => db.Ucasti.Where(u => u.Id == s.UcastId)
            .ExecuteUpdateAsync(x => x.SetProperty(u => u.PocetOsob, 3)));
        Assert.Equal(HttpStatusCode.Created, (await VydejAsync(telefon)).StatusCode);

        // Bez počtu osob výchozí strop.
        var bez = await SvetAsync(pocetOsob: null);
        var (_, telefonBez) = await KormidelnikAsync(bez);
        var stavBez = (await telefonBez.GetFromJsonAsync<StavKormidelnikaDto>("/klice/qr-na-regatu"))!;
        Assert.Equal(KlicKormidelnika.VychoziStrop, stavBez.Strop);
        Assert.Equal(KlicKormidelnika.VychoziStrop - 1, stavBez.Zbyva);
    }

    /// <summary>
    /// Mez 4: jen do konce klíče kormidelníka, jen neodebraný klíč a jen na
    /// regatu, která není zrušená.
    /// </summary>
    [Fact]
    public async Task Mez4_po_konci_klice_odebranim_ani_na_zrusenou_regatu_nevydava()
    {
        var s = await SvetAsync();
        var (kormidelnik, telefon) = await KormidelnikAsync(s);
        var klic = await KlicAsync(kormidelnik);

        // Po konci: služba s hodinami za PlatiDo.
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var hodiny = new Hodiny(klic.PlatiDo!.Value);
            var sluzba = new KlicKormidelnika(db, hodiny, new KliceSprava(db, hodiny));
            var sledovany = await db.Klice.SingleAsync(k => k.Id == klic.Id);
            Assert.False((await sluzba.StavAsync(sledovany, default)).Smi);
            Assert.Null((await sluzba.VydejAsync(sledovany, null, default)).Pozvanka);

            // Minutu před koncem ještě ano — mez stojí na PlatiDo, ne jinde.
            hodiny.Ted = klic.PlatiDo.Value.AddMinutes(-1);
            Assert.True((await sluzba.StavAsync(sledovany, default)).Smi);
        }

        // Zrušená regata.
        await VeScope(db => db.Zavody.Where(z => z.Id == s.ZavodId)
            .ExecuteUpdateAsync(x => x.SetProperty(z => z.Stav, StavZavodu.Zruseny)));
        Assert.Equal(HttpStatusCode.Conflict, (await VydejAsync(telefon)).StatusCode);
        await VeScope(db => db.Zavody.Where(z => z.Id == s.ZavodId)
            .ExecuteUpdateAsync(x => x.SetProperty(z => z.Stav, StavZavodu.Planovany)));
        Assert.Equal(HttpStatusCode.Created, (await VydejAsync(telefon)).StatusCode);

        // Odebraný klíč se neozve vůbec.
        await VeScope(db => db.Klice.Where(k => k.Id == klic.Id)
            .ExecuteUpdateAsync(x => x.SetProperty(k => k.OdebranV, DateTimeOffset.UtcNow)));
        Assert.Equal(HttpStatusCode.Unauthorized, (await VydejAsync(telefon)).StatusCode);
    }

    /// <summary>
    /// U lodi bez značky se nic nemění: QR od stolu klíč kormidelníka nedá
    /// a držitel klíče bez účtu dál nevydává — ani s podvrženým příznakem.
    /// </summary>
    [Fact]
    public async Task Lod_bez_znacky_se_nemeni()
    {
        var s = await SvetAsync(pujcovni: false);
        var p = await OdStoluAsync(s);
        Assert.False(p.Kormidelnik);
        var (klic, telefon) = await UplatniAsync(p.Kod);
        Assert.False((await KlicAsync(klic)).Kormidelnik);
        Assert.False(klic.Pujcovni);
        Assert.False(klic.Kormidelnik);
        Assert.Equal(HttpStatusCode.Forbidden, (await VydejAsync(telefon)).StatusCode);

        // Sabotáž: příznak podvržený klíči soukromé lodi, který vydal účet
        // bez práv k regatě (třeba kapitán z appky). U lodi bez značky
        // rozhoduje vydavatel, ne příznak (dočasný kapitán, 12. 12. 2026).
        var (_, cizi) = await UcetBezPravAsync("cizi");
        await VeScope(db => db.Klice.Where(k => k.Otisk == Otisk(klic.Klic))
            .ExecuteUpdateAsync(x => x.SetProperty(k => k.Kormidelnik, true).SetProperty(k => k.VydalUcetId, cizi)));
        Assert.Equal(HttpStatusCode.Forbidden, (await VydejAsync(telefon)).StatusCode);

        // Bez klíče 401, ne 400 za tělo.
        Assert.Equal(HttpStatusCode.Unauthorized, (await VydejAsync(fixture.CreateClient())).StatusCode);
    }

    /// <summary>
    /// Pravidlo 2b: u půjčovní lodi je telefon s klíčem kormidelníka
    /// kapitánův, i bez účtu. Klíč posádky ne; u lodi bez značky příznak
    /// nic neznamená.
    /// </summary>
    [Fact]
    public async Task Pravidlo_2b_bere_klic_kormidelnika_jako_kapitanuv()
    {
        var s = await SvetAsync();
        var (kormidelnik, telefon) = await KormidelnikAsync(s);
        var vydana = (await (await VydejAsync(telefon, "Jana")).Content.ReadFromJsonAsync<PozvankaKormidelnikaDto>())!;
        var (posadka, _) = await UplatniAsync(vydana.Pozvanka.Kod);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var zavodnik = new ZavodnikSprava(db, TimeProvider.System);
            var muj = await db.Klice.SingleAsync(k => k.Otisk == Otisk(posadka.Klic));
            var obrazovka = (await zavodnik.DnesAsync(muj, default))!;
            Assert.Equal(RolePosadky.Kapitan, obrazovka.Posadka.Single(c => c.Jmeno == "Petr").Role);
            Assert.Null(obrazovka.Posadka.Single(c => c.Jmeno == "Jana").Role);
        }

        var soukroma = await SvetAsync(pujcovni: false);
        var p = await OdStoluAsync(soukroma, "Pavel");
        var (klic, _) = await UplatniAsync(p.Kod);
        var (_, cizi) = await UcetBezPravAsync("cizi2b");
        await VeScope(db => db.Klice.Where(k => k.Otisk == Otisk(klic.Klic))
            .ExecuteUpdateAsync(x => x.SetProperty(k => k.Kormidelnik, true).SetProperty(k => k.VydalUcetId, cizi)));
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var muj = await db.Klice.SingleAsync(k => k.Otisk == Otisk(klic.Klic));
            var obrazovka = (await new ZavodnikSprava(db, TimeProvider.System).DnesAsync(muj, default))!;
            Assert.Null(Assert.Single(obrazovka.Posadka).Role);
        }
    }

    /// <summary>
    /// Řádek prezence: značka a počet QR u půjčovní lodi; u lodi bez značky,
    /// jejíž majitel není kormidelník, příznak „vypadá jako půjčovní“ a po QR
    /// od stolu podnět správci na kartě Lodě. Plachta půjčovní lodi u jiné
    /// lodi upozorní.
    /// </summary>
    [Fact]
    public async Task Prezence_nese_znacku_pocet_qr_podnet_i_plachtu()
    {
        var s = await SvetAsync();
        await KormidelnikAsync(s);
        var soukroma = await SvetAsync(pujcovni: false);

        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var prihlasky = sp.GetRequiredService<PrihlaskySprava>();
        var kapitanstvi = sp.GetRequiredService<KapitanstviSprava>();

        var lod = (await prihlasky.PrehledAsync(s.ZavodId, poradatel: true, default)).Lode.Single();
        Assert.True(lod.Pujcovni);
        Assert.Equal(1, lod.QrNaRegatu);
        Assert.False(lod.VypadaJakoPujcovni);

        var jina = (await prihlasky.PrehledAsync(soukroma.ZavodId, poradatel: true, default)).Lode.Single();
        Assert.False(jina.Pujcovni);
        Assert.True(jina.VypadaJakoPujcovni);
        Assert.False((await kapitanstvi.SeznamAsync(soukroma.SerieId, default)).Single().VypadaJakoPujcovni);

        // QR od stolu k té lodi: podnět správci.
        await OdStoluAsync(soukroma);
        Assert.True((await kapitanstvi.SeznamAsync(soukroma.SerieId, default)).Single().VypadaJakoPujcovni);

        // Nová loď s plachtou půjčovní lodi.
        var db = sp.GetRequiredService<AppDbContext>();
        var plachta = await db.Lode.Where(l => l.Id == s.LodId).Select(l => new { l.CisloPlachty, l.Nazev }).SingleAsync();
        await db.Lode.Where(l => l.Id == soukroma.LodId)
            .ExecuteUpdateAsync(x => x.SetProperty(l => l.CisloPlachty, plachta.CisloPlachty!.ToLowerInvariant().Replace(" ", "")));
        jina = (await prihlasky.PrehledAsync(soukroma.ZavodId, poradatel: true, default)).Lode.Single();
        Assert.Equal(plachta.Nazev, jina.PlachtaPujcovni);
    }

    /// <summary>
    /// <b>Dočasný kapitán lodi bez značky</b> (prezence, Filip 12. 12. 2026):
    /// QR od stolu s volbou „Dočasný kapitán“ dá klíč kormidelníka i soukromé
    /// lodi — jen na tuhle regatu a se stejným stropem. Trvalý kapitán lodi
    /// zůstává; klíč posádky dál nevydává.
    /// </summary>
    [Fact]
    public async Task Docasny_kapitan_soukrome_lodi_vyda_posadce_jen_na_regatu()
    {
        var s = await SvetAsync(pujcovni: false, pocetOsob: 2);
        var (_, trvaly) = await UcetBezPravAsync("trvaly");
        await VeScope(async db =>
        {
            db.VazbyKLodim.Add(new VazbaKLodi
            {
                LodId = s.LodId, UzivatelId = trvaly, Role = RoleKLodi.Kapitan, Puvod = PuvodVazby.Email,
                VzniklaV = DateTimeOffset.UtcNow,
            });
            return await db.SaveChangesAsync();
        });

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var prihlasky = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();
            Assert.False((await prihlasky.PrehledAsync(s.ZavodId, poradatel: true, default)).Lode.Single().DocasnyKapitan);
        }

        var p = await DocasnyAsync(s, "Pavel");
        Assert.True(p.Kormidelnik);
        Assert.Equal(s.ZavodId, p.ZavodId);

        // Prezence to ví už z nenaskenovaného QR.
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var prihlasky = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();
            Assert.True((await prihlasky.PrehledAsync(s.ZavodId, poradatel: true, default)).Lode.Single().DocasnyKapitan);
        }

        var (klic, telefon) = await UplatniAsync(p.Kod);
        Assert.True(klic.Kormidelnik);
        Assert.False(klic.Pujcovni);
        Assert.Equal(s.ZavodId, klic.ZavodId);
        Assert.NotNull(klic.PlatiDo);

        // Strop 2: klíč dočasného kapitána a jeden další.
        var vydana = await VydejAsync(telefon, "Jana");
        Assert.Equal(HttpStatusCode.Created, vydana.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await VydejAsync(telefon)).StatusCode);
        var posadka = (await vydana.Content.ReadFromJsonAsync<PozvankaKormidelnikaDto>())!;
        Assert.False(posadka.Pozvanka.Kormidelnik);
        var (klicPosadky, telefonPosadky) = await UplatniAsync(posadka.Pozvanka.Kod);
        Assert.False(klicPosadky.Kormidelnik);
        Assert.Equal(klic.PlatiDo, klicPosadky.PlatiDo);
        Assert.Equal(HttpStatusCode.Forbidden, (await VydejAsync(telefonPosadky)).StatusCode);

        // Trvalý kapitán zůstal a klíč dočasného je na regatě kapitánův.
        Assert.True(await VeScope(db => db.VazbyKLodim.AnyAsync(
            v => v.LodId == s.LodId && v.UzivatelId == trvaly && v.Role == RoleKLodi.Kapitan)));
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var muj = await db.Klice.SingleAsync(k => k.Otisk == Otisk(klicPosadky.Klic));
            var obrazovka = (await new ZavodnikSprava(db, TimeProvider.System).DnesAsync(muj, default))!;
            Assert.Equal(RolePosadky.Kapitan, obrazovka.Posadka.Single(c => c.Jmeno == "Pavel").Role);
            Assert.Null(obrazovka.Posadka.Single(c => c.Jmeno == "Jana").Role);
        }

        // Sabotáž: vydavatel přijde o právo pořadatele — klíč přestane vydávat.
        await VeScope(db => db.Opravneni.Where(o => o.UzivatelId == s.StulId).ExecuteDeleteAsync());
        await VeScope(db => db.Ucasti.Where(u => u.Id == s.UcastId)
            .ExecuteUpdateAsync(x => x.SetProperty(u => u.PocetOsob, 5)));
        Assert.Equal(HttpStatusCode.Forbidden, (await VydejAsync(telefon)).StatusCode);
    }

    /// <summary>
    /// Dočasného kapitána vydá jen pořadatel té regaty, rozhodčí ročníku nebo
    /// správce: účet bez práv (třeba člen posádky) ani pořadatel cizí regaty
    /// ne, a loď, která regatu nejede, taky ne.
    /// </summary>
    [Fact]
    public async Task Docasneho_kapitana_nevyda_posadka_ani_cizi_poradatel()
    {
        var s = await SvetAsync(pujcovni: false);
        var jina = await SvetAsync(pujcovni: false);
        var telo = new { lodId = s.LodId, docasnyKapitan = true };

        var (clen, _) = await UcetBezPravAsync("clen");
        Assert.Equal(HttpStatusCode.Forbidden, (await clen.PostAsJsonAsync(s.Cesta, telo)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await jina.Stul.PostAsJsonAsync(s.Cesta, telo)).StatusCode);

        // Pořadatel své regaty, ale s lodí, která ji nejede: 409, nic nevznikne.
        var odpoved = await jina.Stul.PostAsJsonAsync(jina.Cesta, telo);
        Assert.Equal(HttpStatusCode.Conflict, odpoved.StatusCode);
        Assert.False(await VeScope(db => db.Pozvanky.AnyAsync(p => p.LodId == s.LodId)));
    }
}
