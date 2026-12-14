using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Kanál regaty rozbaluje server (12. 12. 2026): zpráva regaty dojde
/// telefonům účtů s lodí na regatě a posádce s účtem, aniž by se appka
/// k regatě hlásila. Ne lodím stejnojmenné regaty v jiném ročníku a ne
/// lodím se zrušenou účastí.
/// </summary>
public class KanalRegatyPravidlaTests
{
    [Fact]
    public void Odber_regaty_nese_rocnik_i_regatu()
    {
        Assert.Equal("zavod:2027/jarni-vitr", Odbery.Zavod("2027", "jarni-vitr"));
        Assert.Equal(("2027", "jarni-vitr"), Odbery.ZeZavodu("zavod:2027/jarni-vitr"));
        Assert.Null(Odbery.ZeZavodu("zavod:jarni-vitr"));
        Assert.Null(Odbery.ZeZavodu("serie:2027"));
    }
}

[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class KanalRegatyTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 8, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task Zprava_regaty_dojde_lodim_na_regate_a_jejich_posadce()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..10];

        Uzivatel Ucet(string jmeno) => new() { Id = Guid.NewGuid(), Zobrazovane = $"{jmeno} {znacka}" };
        var kapitan = Ucet("Kapitán");
        var clen = Ucet("Člen");
        var cizi = Ucet("Cizí");
        var jinde = Ucet("Jinde");
        var zrusena = Ucet("Zrušená");
        db.Uzivatele.AddRange(kapitan, clen, cizi, jinde, zrusena);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        Lod NovaLod(string n) => new() { Nazev = $"{n} {znacka}", MajitelId = osoba.Id };
        var lod = NovaLod("Na regatě");
        var lodJinde = NovaLod("Jinde");
        var lodZrusena = NovaLod("Zrušená");
        db.Lode.AddRange(lod, lodJinde, lodZrusena);
        var serie = new Serie { Slug = $"kanal-{znacka}", Nazev = "Kanál", Rok = 2027 };
        var jina = new Serie { Slug = $"jina-{znacka}", Nazev = "Jiný", Rok = 2026 };
        db.Serie.AddRange(serie, jina);
        await db.SaveChangesAsync();

        var kat = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        var katJina = new Kategorie { SerieId = jina.Id, Nazev = "Race" };
        db.Kategorie.AddRange(kat, katJina);
        // Stejný slug regaty v obou ročnících.
        var regata = new Zavod { SerieId = serie.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr", Datum = new DateOnly(2027, 5, 15) };
        var regataJinde = new Zavod { SerieId = jina.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr", Datum = new DateOnly(2026, 5, 15) };
        db.Zavody.AddRange(regata, regataJinde);
        await db.SaveChangesAsync();

        var p = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kat.Id };
        var pZrusena = new Prihlaska { SerieId = serie.Id, LodId = lodZrusena.Id, KategorieId = kat.Id };
        var pJinde = new Prihlaska { SerieId = jina.Id, LodId = lodJinde.Id, KategorieId = katJina.Id };
        db.Prihlasky.AddRange(p, pZrusena, pJinde);
        await db.SaveChangesAsync();

        var ucast = new Ucast { ZavodId = regata.Id, PrihlaskaId = p.Id };
        db.Ucasti.AddRange(
            ucast,
            new Ucast { ZavodId = regata.Id, PrihlaskaId = pZrusena.Id, Stav = StavUcasti.Zrusena },
            new Ucast { ZavodId = regataJinde.Id, PrihlaskaId = pJinde.Id });
        db.VazbyKLodim.AddRange(
            new VazbaKLodi { LodId = lod.Id, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan, VzniklaV = Ted },
            new VazbaKLodi { LodId = lodJinde.Id, UzivatelId = jinde.Id, Role = RoleKLodi.Kapitan, VzniklaV = Ted },
            new VazbaKLodi { LodId = lodZrusena.Id, UzivatelId = zrusena.Id, Role = RoleKLodi.Kapitan, VzniklaV = Ted });
        await db.SaveChangesAsync();
        db.ClenovePosadky.Add(new ClenPosadky { UcastId = ucast.Id, Jmeno = "Člen", UzivatelId = clen.Id, ZapsanoV = Ted });

        string Token(string kdo) => $"ExponentPushToken[{kdo}-{znacka}]";
        Zarizeni Telefon(string kdo, Guid? ucet, string odbery = "") => new()
        {
            Token = Token(kdo), Odbery = odbery, UzivatelId = ucet, ZapsanoV = Ted, NaposledyV = Ted,
        };
        var odber = Odbery.Zavod(serie.Slug, "jarni-vitr");
        db.Zarizeni.AddRange(
            Telefon("kapitan", kapitan.Id),
            Telefon("clen", clen.Id),
            Telefon("cizi", cizi.Id),
            Telefon("jinde", jinde.Id),
            Telefon("zrusena", zrusena.Id),
            Telefon("sleduje", null, odber));
        await db.SaveChangesAsync();

        var tokeny = await new UpozorneniSprava(db, new ZastavenyCas(Ted)).TokenyAsync(odber, default);

        Assert.Equal(
            new[] { "clen", "kapitan", "sleduje" }.Select(Token).Order(),
            tokeny.Order());
    }

    /// <summary>
    /// ZA5 (konzilium rozhodci-2 P3): telefon posádky bez účtu, připojený
    /// k lodi jen QR, dostane zprávy regaty, na kterou ta loď jede. Ne po
    /// odebrání klíče, ne odepnutý („dneska nejedu"), klíč na regatu jen
    /// na svou regatu a jen do konce platnosti.
    /// </summary>
    [Fact]
    public async Task Zprava_regaty_dojde_i_telefonu_jen_s_klicem_lodi()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..10];

        var vydal = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Kapitán {znacka}" };
        db.Uzivatele.Add(vydal);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var lod = new Lod { Nazev = $"Na regatě {znacka}", MajitelId = osoba.Id };
        var lodDoma = new Lod { Nazev = $"Doma {znacka}", MajitelId = osoba.Id };
        db.Lode.AddRange(lod, lodDoma);
        var serie = new Serie { Slug = $"klic-{znacka}", Nazev = "Klíč", Rok = 2027 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var kat = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        db.Kategorie.Add(kat);
        var regata = new Zavod { SerieId = serie.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr", Datum = new DateOnly(2027, 5, 15) };
        var jinaRegata = new Zavod { SerieId = serie.Id, Slug = "izolepa", Nazev = "Izolepa", Datum = new DateOnly(2027, 7, 31) };
        db.Zavody.AddRange(regata, jinaRegata);
        await db.SaveChangesAsync();

        var p = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kat.Id };
        var pDoma = new Prihlaska { SerieId = serie.Id, LodId = lodDoma.Id, KategorieId = kat.Id };
        db.Prihlasky.AddRange(p, pDoma);
        await db.SaveChangesAsync();
        db.Ucasti.AddRange(
            new Ucast { ZavodId = regata.Id, PrihlaskaId = p.Id },
            new Ucast { ZavodId = jinaRegata.Id, PrihlaskaId = pDoma.Id });
        await db.SaveChangesAsync();

        KlicLodi Klic(string kdo, int lodId) => new()
        {
            LodId = lodId, Otisk = $"otisk-{kdo}-{znacka}", VydalUcetId = vydal.Id, VydanV = Ted,
        };
        var staly = Klic("staly", lod.Id);
        var odebrany = Klic("odebrany", lod.Id);
        odebrany.OdebranV = Ted.AddDays(-1);
        var odepnuty = Klic("odepnuty", lod.Id);
        odepnuty.Sleduje = false;
        var doma = Klic("doma", lodDoma.Id);
        var naRegatu = Klic("na-regatu", lod.Id);
        naRegatu.ZavodId = regata.Id;
        naRegatu.PlatiOd = Ted.AddHours(-8);
        naRegatu.PlatiDo = Ted.AddHours(16);
        var naJinou = Klic("na-jinou", lod.Id);
        naJinou.ZavodId = jinaRegata.Id;
        naJinou.PlatiOd = Ted.AddDays(77);
        naJinou.PlatiDo = Ted.AddDays(78);
        var propadly = Klic("propadly", lod.Id);
        propadly.ZavodId = regata.Id;
        propadly.PlatiOd = Ted.AddDays(-2);
        propadly.PlatiDo = Ted.AddHours(-1);
        db.Klice.AddRange(staly, odebrany, odepnuty, doma, naRegatu, naJinou, propadly);
        await db.SaveChangesAsync();

        string Token(string kdo) => $"ExponentPushToken[klic-{kdo}-{znacka}]";
        Zarizeni Telefon(string kdo, int? klic = null, int? klicNaRegatu = null) => new()
        {
            Token = Token(kdo), Odbery = "", KlicLodiId = klic, KlicNaRegatuId = klicNaRegatu,
            ZapsanoV = Ted, NaposledyV = Ted,
        };
        db.Zarizeni.AddRange(
            Telefon("staly", staly.Id),
            Telefon("odebrany", odebrany.Id),
            Telefon("odepnuty", odepnuty.Id),
            Telefon("doma", doma.Id),
            Telefon("na-regatu", klicNaRegatu: naRegatu.Id),
            // Stálý klíč jiné lodi, na tuhle regatu QR od lodi na regatě.
            Telefon("host", doma.Id, naRegatu.Id),
            Telefon("na-jinou", klicNaRegatu: naJinou.Id),
            Telefon("propadly", klicNaRegatu: propadly.Id),
            Telefon("bez-klice"));
        await db.SaveChangesAsync();

        var tokeny = await new UpozorneniSprava(db, new ZastavenyCas(Ted))
            .TokenyAsync(Odbery.Zavod(serie.Slug, "jarni-vitr"), default);

        Assert.Equal(
            new[] { "host", "na-regatu", "staly" }.Select(Token).Order(),
            tokeny.Order());
    }

    /// <summary>
    /// Registrace k upozorněním zapíše oba klíče, které telefon drží,
    /// a registrace bez nich vazbu smaže — stejně jako u účtu. Neznámý
    /// klíč nic neshodí.
    /// </summary>
    [Fact]
    public async Task Registrace_s_klicem_lodi_zapise_vazbu_a_bez_nej_ji_smaze()
    {
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var tajneStaly = $"staly-{znacka}";
        var tajneRegata = $"regata-{znacka}";
        static string Otisk(string t) => Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(t)));

        int stalyId, regataId;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var vydal = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Kapitán {znacka}" };
            db.Uzivatele.Add(vydal);
            var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
            db.Osoby.Add(osoba);
            await db.SaveChangesAsync();
            var lod = new Lod { Nazev = $"Registrace {znacka}", MajitelId = osoba.Id };
            db.Lode.Add(lod);
            await db.SaveChangesAsync();
            var staly = new KlicLodi { LodId = lod.Id, Otisk = Otisk(tajneStaly), VydalUcetId = vydal.Id, VydanV = DateTimeOffset.UtcNow };
            var regata = new KlicLodi
            {
                LodId = lod.Id, Otisk = Otisk(tajneRegata), VydalUcetId = vydal.Id, VydanV = DateTimeOffset.UtcNow,
                PlatiOd = DateTimeOffset.UtcNow.AddDays(-1), PlatiDo = DateTimeOffset.UtcNow.AddDays(1),
            };
            db.Klice.AddRange(staly, regata);
            await db.SaveChangesAsync();
            (stalyId, regataId) = (staly.Id, regata.Id);
        }

        var token = $"ExponentPushToken[registrace-{znacka}]";
        async Task<Zarizeni> Registruj(string? staly, string? regata)
        {
            using var c = fixture.CreateClient();
            if (staly is not null) c.DefaultRequestHeaders.Add(KliceSprava.Hlavicka, staly);
            if (regata is not null) c.DefaultRequestHeaders.Add(KliceSprava.HlavickaNaRegatu, regata);
            var r = await c.PutAsJsonAsync("/zarizeni", new { token, platforma = "Android", odbery = Array.Empty<string>() });
            Assert.Equal(HttpStatusCode.NoContent, r.StatusCode);
            await using var scope = fixture.Services.CreateAsyncScope();
            return await scope.ServiceProvider.GetRequiredService<AppDbContext>().Zarizeni.AsNoTracking()
                .SingleAsync(z => z.Token == token);
        }

        var s = await Registruj(tajneStaly, tajneRegata);
        Assert.Equal(stalyId, s.KlicLodiId);
        Assert.Equal(regataId, s.KlicNaRegatuId);

        var neznamy = await Registruj("tohle-neni-klic", null);
        Assert.Null(neznamy.KlicLodiId);
        Assert.Null(neznamy.KlicNaRegatuId);

        await Registruj(tajneStaly, null);
        var bez = await Registruj(null, null);
        Assert.Null(bez.KlicLodiId);
    }
}
