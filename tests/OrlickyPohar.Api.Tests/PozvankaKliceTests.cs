using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Pravidla krátkého kódu a limitu pokusů bez databáze.
/// </summary>
public class PozvankaKliceCisteTests
{
    [Theory]
    [InlineData("ABC234", true)]
    [InlineData(" abc-234 ", true)]
    [InlineData("ABC 234", true)]
    [InlineData("q2xU7d0Jp1lZb6m8Yk3Vh5Rc9Ta4Ns0WgEfLiOoPuMs", false)]
    public void Kratky_kod_se_pozna_podle_delky(string kod, bool kratky) =>
        Assert.Equal(kratky, KliceSprava.JeKratkyKod(kod));

    [Theory]
    [InlineData(0, 0, true)]
    [InlineData(LimitKratkehoKodu.NejvicZIp - 1, 0, true)]
    [InlineData(LimitKratkehoKodu.NejvicZIp, 0, false)]
    [InlineData(0, LimitKratkehoKodu.NejvicCelkem - 1, true)]
    [InlineData(0, LimitKratkehoKodu.NejvicCelkem, false)]
    public void Limit_hlida_adresu_i_soucet(int zIp, int celkem, bool pustit) =>
        Assert.Equal(pustit, LimitKratkehoKodu.Pustit(zIp, celkem));

    [Fact]
    public void Kazdy_duvod_ma_vetu()
    {
        foreach (var d in new[] { DuvodPozvanky.Pouzita, DuvodPozvanky.Vyprsela, DuvodPozvanky.Neplatna, DuvodPozvanky.Limit })
        {
            var dto = DuvodPozvanky.Dto(d);
            Assert.Equal(d, dto.Duvod);
            Assert.False(string.IsNullOrWhiteSpace(dto.Chyba));
        }
    }
}

/// <summary>
/// Krátký kód pod QR, náhled pozvánky a rozlišené důvody (konzilium
/// posádky, ZAVER body 2 a 7, „Rozhodl Filip" bod 1). Proti reálnému
/// PostgreSQL: unikátní otisk krátkého kódu, podmíněná spotřeba i limit
/// pokusů pod zámkem stojí na databázi.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PozvankaKliceTests(PostgresFixture fixture)
{
    private sealed class Hodiny(DateTimeOffset ted) : TimeProvider
    {
        public DateTimeOffset Ted { get; set; } = ted;
        public override DateTimeOffset GetUtcNow() => Ted;
    }

    private (AppDbContext Db, KliceSprava Klice, Hodiny Hodiny) Sluzby()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hodiny = new Hodiny(DateTimeOffset.UtcNow);
        return (db, new KliceSprava(db, hodiny), hodiny);
    }

    private static async Task<(Guid Kapitan, Lod Lod)> LodAsync(AppDbContext db)
    {
        var u = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Kapitán pozvánek" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = "Pozvánkový" };
        db.Uzivatele.Add(u);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var znacka = Guid.NewGuid().ToString("N");
        var lod = new Lod { Nazev = $"BÁRA {znacka}"[..20], CisloPlachty = $"CZE {znacka[..5]}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        await db.SaveChangesAsync();
        return (u.Id, lod);
    }

    /// <summary>Unikátní adresa pro test: limit se počítá na adresu a databázi sdílí celá kolekce.</summary>
    private static string NovaIp() => $"198.51.100.{Random.Shared.Next(1, 255)}-{Guid.NewGuid():N}"[..40];

    private HttpClient Klient(string ip)
    {
        var k = fixture.CreateClient();
        k.DefaultRequestHeaders.Add("CF-Connecting-IP", ip);
        return k;
    }

    [Fact]
    public async Task Kratky_kod_ma_abecedu_kodu_do_posadky_a_v_databazi_je_jen_otisk()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);

        var p = await klice.PozviAsync(lod.Id, kapitan, null, default);

        Assert.Equal(Kody.Delka, p.KratkyKod.Length);
        Assert.All(p.KratkyKod, z => Assert.Contains(z, Kody.Abeceda));
        var ulozena = await db.Pozvanky.AsNoTracking().SingleAsync(x => x.Id == p.Id);
        Assert.NotNull(ulozena.OtiskKratky);
        Assert.NotEqual(p.KratkyKod, ulozena.OtiskKratky);
        Assert.DoesNotContain(p.KratkyKod, ulozena.OtiskKratky);
    }

    [Fact]
    public async Task Kratky_kod_uplatni_pozvanku_jednou_a_spotrebuje_i_dlouhy()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var p = await klice.PozviAsync(lod.Id, kapitan, "Jarda", default);

        // Opis s mezerou a malými písmeny projde.
        var opis = $"{p.KratkyKod[..3].ToLowerInvariant()} {p.KratkyKod[3..]}";
        var (u, duvod) = await klice.ZkusUplatnitAsync(opis, default);

        Assert.Null(duvod);
        Assert.Equal(lod.Id, u!.LodId);
        Assert.Equal(lod.CisloPlachty, u.CisloPlachty);
        Assert.Equal("Jarda", u.Jmeno);

        Assert.Equal(DuvodPozvanky.Pouzita, (await klice.ZkusUplatnitAsync(p.KratkyKod, default)).Duvod);
        Assert.Equal(DuvodPozvanky.Pouzita, (await klice.ZkusUplatnitAsync(p.Kod, default)).Duvod);
    }

    [Fact]
    public async Task Duvody_se_rozlisi_pouzita_vyprsela_neplatna()
    {
        var (db, klice, hodiny) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var pouzita = await klice.PozviAsync(lod.Id, kapitan, null, default);
        var propadla = await klice.PozviAsync(lod.Id, kapitan, null, default);
        await klice.UplatniAsync(pouzita.Kod, default);

        hodiny.Ted += KliceSprava.PlatnostPozvanky + TimeSpan.FromSeconds(1);

        Assert.Equal(DuvodPozvanky.Pouzita, (await klice.ZkusUplatnitAsync(pouzita.Kod, default)).Duvod);
        Assert.Equal(DuvodPozvanky.Vyprsela, (await klice.ZkusUplatnitAsync(propadla.Kod, default)).Duvod);
        Assert.Equal(DuvodPozvanky.Vyprsela, (await klice.ZkusUplatnitAsync(propadla.KratkyKod, default)).Duvod);
        Assert.Equal(DuvodPozvanky.Neplatna, (await klice.ZkusUplatnitAsync("ABC", default)).Duvod);
        Assert.Equal(DuvodPozvanky.Neplatna, (await klice.ZkusUplatnitAsync(new string('x', 43), default)).Duvod);
    }

    [Fact]
    public async Task Soubezne_uplatneni_da_klic_jen_jednomu_telefonu()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var p = await klice.PozviAsync(lod.Id, kapitan, null, default);

        var vysledky = await Task.WhenAll(Enumerable.Range(0, 6).Select(async _ =>
        {
            await using var scope = fixture.Services.CreateAsyncScope();
            var db2 = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            return await new KliceSprava(db2, TimeProvider.System).ZkusUplatnitAsync(p.Kod, default);
        }));

        Assert.Single(vysledky, v => v.Uplatneni is not null);
        Assert.All(vysledky.Where(v => v.Uplatneni is null), v => Assert.Equal(DuvodPozvanky.Pouzita, v.Duvod));
        Assert.Equal(1, await db.Klice.CountAsync(k => k.LodId == lod.Id));
    }

    [Fact]
    public async Task Nahled_nic_nespotrebuje()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var p = await klice.PozviAsync(lod.Id, kapitan, "Eva", default);

        var (nahled, duvod) = await klice.NahledAsync(p.KratkyKod, default);
        Assert.Null(duvod);
        Assert.Equal(lod.Nazev, nahled!.LodNazev);
        Assert.Equal(lod.CisloPlachty, nahled.CisloPlachty);
        Assert.Equal("Eva", nahled.Jmeno);
        Assert.NotNull((await klice.NahledAsync(p.Kod, default)).Nahled);

        Assert.Null(await db.Pozvanky.AsNoTracking().Where(x => x.Id == p.Id).Select(x => x.UplatnenaV).SingleAsync());
        Assert.NotNull(await klice.UplatniAsync(p.Kod, default));
        Assert.Equal(DuvodPozvanky.Pouzita, (await klice.NahledAsync(p.KratkyKod, default)).Duvod);
    }

    /// <summary>
    /// <b>Starý klient se nerozbije</b>: appka (`app/src/lib/klic.ts`,
    /// <c>uplatni</c>) čte jen status — 400 je „neplatí", 200 nese klíč.
    /// Obojí zůstává; v těle přibyl důvod a v úspěchu číslo plachty.
    /// </summary>
    [Fact]
    public async Task Endpoint_uplatneni_drzi_status_a_prida_duvod_i_cislo_plachty()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var p = await klice.PozviAsync(lod.Id, kapitan, null, default);
        using var klient = Klient(NovaIp());

        var ok = await klient.PostAsJsonAsync("/klice/uplatnit", new { kod = p.Kod });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        var u = await ok.Content.ReadFromJsonAsync<UplatneniDto>();
        Assert.Equal(lod.CisloPlachty, u!.CisloPlachty);
        Assert.False(string.IsNullOrEmpty(u.Klic));

        var znovu = await klient.PostAsJsonAsync("/klice/uplatnit", new { kod = p.Kod });
        Assert.Equal(HttpStatusCode.BadRequest, znovu.StatusCode);
        Assert.Equal(DuvodPozvanky.Pouzita, (await znovu.Content.ReadFromJsonAsync<NeplatnaPozvankaDto>())!.Duvod);

        var vymyslena = await klient.PostAsJsonAsync("/klice/uplatnit", new { kod = "tohle-nikdy-nebylo" });
        Assert.Equal(HttpStatusCode.BadRequest, vymyslena.StatusCode);
        Assert.Equal(DuvodPozvanky.Neplatna, (await vymyslena.Content.ReadFromJsonAsync<NeplatnaPozvankaDto>())!.Duvod);
    }

    [Fact]
    public async Task Endpoint_nahledu_vrati_lod_a_nespotrebuje()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var p = await klice.PozviAsync(lod.Id, kapitan, null, default);
        using var klient = Klient(NovaIp());

        var n = await klient.PostAsJsonAsync("/klice/nahled", new { kod = p.KratkyKod });
        Assert.Equal(HttpStatusCode.OK, n.StatusCode);
        var nahled = await n.Content.ReadFromJsonAsync<NahledPozvankyDto>();
        Assert.Equal(lod.Id, nahled!.LodId);
        Assert.Equal(lod.CisloPlachty, nahled.CisloPlachty);

        var u = await klient.PostAsJsonAsync("/klice/uplatnit", new { kod = p.KratkyKod });
        Assert.Equal(HttpStatusCode.OK, u.StatusCode);

        var po = await klient.PostAsJsonAsync("/klice/nahled", new { kod = p.Kod });
        Assert.Equal(HttpStatusCode.BadRequest, po.StatusCode);
        Assert.Equal(DuvodPozvanky.Pouzita, (await po.Content.ReadFromJsonAsync<NeplatnaPozvankaDto>())!.Duvod);
    }

    /// <summary>
    /// Krátký kód i náhled hlídá limit na adresu; <b>dlouhé tajemství
    /// z QR ne</b>, aby skript, který zkouší krátké kódy, nezastavil QR.
    /// </summary>
    [Fact]
    public async Task Limit_pokusu_zastavi_kratky_kod_i_nahled_ale_ne_QR()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var platna = await klice.PozviAsync(lod.Id, kapitan, null, default);
        var ip = NovaIp();
        using var klient = Klient(ip);

        for (var i = 0; i < LimitKratkehoKodu.NejvicZIp / 2; i++)
        {
            var hadani = await klient.PostAsJsonAsync("/klice/uplatnit", new { kod = "222222" });
            Assert.Equal(HttpStatusCode.BadRequest, hadani.StatusCode);
            var nahled = await klient.PostAsJsonAsync("/klice/nahled", new { kod = "222223" });
            Assert.Equal(HttpStatusCode.BadRequest, nahled.StatusCode);
        }

        // Strop je vyčerpaný: platný krátký kód z téže adresy už neprojde…
        var zastaveny = await klient.PostAsJsonAsync("/klice/uplatnit", new { kod = platna.KratkyKod });
        Assert.Equal(HttpStatusCode.TooManyRequests, zastaveny.StatusCode);
        Assert.Equal(DuvodPozvanky.Limit, (await zastaveny.Content.ReadFromJsonAsync<NeplatnaPozvankaDto>())!.Duvod);
        var zastavenyNahled = await klient.PostAsJsonAsync("/klice/nahled", new { kod = platna.Kod });
        Assert.Equal(HttpStatusCode.TooManyRequests, zastavenyNahled.StatusCode);

        // …z jiné adresy ano, a pozvánka se tím limitem nespotřebovala.
        using var jiny = Klient(NovaIp());
        Assert.Equal(HttpStatusCode.OK,
            (await jiny.PostAsJsonAsync("/klice/nahled", new { kod = platna.KratkyKod })).StatusCode);

        // QR s dlouhým tajemstvím z vyčerpané adresy projde.
        var qr = await klice.PozviAsync(lod.Id, kapitan, null, default);
        Assert.Equal(HttpStatusCode.OK,
            (await klient.PostAsJsonAsync("/klice/uplatnit", new { kod = qr.Kod })).StatusCode);
    }

    /// <summary>
    /// Celkový strop je na skript, který <b>střídá adresy</b>. Jediná adresa,
    /// která buší dál po vlastním stropu, ho vyčerpat nesmí — jinak by jeden
    /// stroj zastavil krátké kódy všem posádkám (22. 12. 2026).
    /// </summary>
    [Fact]
    public async Task Jedina_adresa_nevycerpa_celkovy_strop()
    {
        var (db, klice, _) = Sluzby();
        var (kapitan, lod) = await LodAsync(db);
        var platna = await klice.PozviAsync(lod.Id, kapitan, null, default);
        using var buseni = Klient(NovaIp());

        for (var i = 0; i < LimitKratkehoKodu.NejvicCelkem + 10; i++)
            await buseni.PostAsJsonAsync("/klice/nahled", new { kod = "222224" });

        Assert.Equal(HttpStatusCode.TooManyRequests,
            (await buseni.PostAsJsonAsync("/klice/nahled", new { kod = platna.KratkyKod })).StatusCode);
        using var jiny = Klient(NovaIp());
        Assert.Equal(HttpStatusCode.OK,
            (await jiny.PostAsJsonAsync("/klice/nahled", new { kod = platna.KratkyKod })).StatusCode);
    }
}
