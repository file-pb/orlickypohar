using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Účet posádky z kapitánova kódu (konzilium vstup návštěvníka, ZAVER bod 4):
/// kód se zamluví dřív, než člověk vyplní účet, a strop nových účtů drží pod
/// zámkem kódu. Proti reálnému PostgreSQL — zámek ani unikátní otisk by
/// in-memory provider neověřil.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ZamluveniKoduTests(PostgresFixture fixture)
{
    /// <summary>Hodiny, které test posouvá: kód platí čtvrt hodiny, zamluvení hodinu.</summary>
    private sealed class Hodiny(DateTimeOffset ted) : TimeProvider
    {
        public DateTimeOffset Ted { get; set; } = ted;
        public override DateTimeOffset GetUtcNow() => Ted;
    }

    private (AppDbContext Db, KodySprava Kody, Hodiny Hodiny) Sluzby()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hodiny = new Hodiny(DateTimeOffset.UtcNow);
        return (db, new KodySprava(db, hodiny, NullLogger<KodySprava>.Instance), hodiny);
    }

    private static async Task<Lod> LodAsync(AppDbContext db)
    {
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = "Zamluvení" };
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();
        var lod = new Lod { Nazev = $"Loď {Guid.NewGuid():N}"[..16], MajitelId = osoba.Id };
        db.Lode.Add(lod);
        await db.SaveChangesAsync();
        return lod;
    }

    private static async Task<Uzivatel> UcetAsync(AppDbContext db, DateTimeOffset? zalozenV = null)
    {
        var u = new Uzivatel
        {
            Id = Guid.CreateVersion7(),
            Zobrazovane = "Účet",
            Email = $"zamluveni-{Guid.NewGuid():N}@example.test",
            ZalozenV = zalozenV ?? DateTimeOffset.UtcNow,
        };
        db.Uzivatele.Add(u);
        await db.SaveChangesAsync();
        return u;
    }

    [Fact]
    public async Task Kod_se_strop_jedna_zamluvi_jednou()
    {
        var (db, kody, _) = Sluzby();
        var lod = await LodAsync(db);
        var kapitan = await UcetAsync(db);
        var kod = await kody.VystavAsync(lod.Id, kapitan.Id, default, stropUctu: 1);

        var prvni = await kody.ZamluvAsync(kod.Kod, default);
        var druhy = await kody.ZamluvAsync(kod.Kod.ToLowerInvariant(), default);

        Assert.NotNull(prvni.Zamluveni);
        Assert.Equal(lod.Nazev, prvni.Zamluveni!.Lod);
        Assert.Equal("vycerpan", druhy.Chyba);
    }

    [Fact]
    public async Task Soubezne_zamluveni_nepreleze_strop()
    {
        var (db, kody, _) = Sluzby();
        var lod = await LodAsync(db);
        var kapitan = await UcetAsync(db);
        var kod = await kody.VystavAsync(lod.Id, kapitan.Id, default, stropUctu: 2);

        var vysledky = await Task.WhenAll(Enumerable.Range(0, 6).Select(async _ =>
        {
            await using var scope = fixture.Services.CreateAsyncScope();
            var db2 = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var k = new KodySprava(db2, TimeProvider.System, NullLogger<KodySprava>.Instance);
            return await k.ZamluvAsync(kod.Kod, default);
        }));

        Assert.Equal(2, vysledky.Count(v => v.Zamluveni is not null));
    }

    [Fact]
    public async Task Chyby_kodu_se_rozlisi()
    {
        var (db, kody, hodiny) = Sluzby();
        var lod = await LodAsync(db);
        var kapitan = await UcetAsync(db);
        var poradatelsky = await kody.VystavAsync(lod.Id, kapitan.Id, default);
        var kapitansky = await kody.VystavAsync(lod.Id, kapitan.Id, default, stropUctu: 1);

        Assert.Equal("neplatny", (await kody.ZamluvAsync("ABC", default)).Chyba);
        Assert.Equal("bez-uctu", (await kody.ZamluvAsync(poradatelsky.Kod, default)).Chyba);

        hodiny.Ted += Kody.Platnost + TimeSpan.FromSeconds(1);
        Assert.Equal("vyprsel", (await kody.ZamluvAsync(kapitansky.Kod, default)).Chyba);
    }

    [Fact]
    public async Task Zamluveni_prezije_kod_a_pripoji_posadku_jednou()
    {
        var (db, kody, hodiny) = Sluzby();
        var lod = await LodAsync(db);
        var kapitan = await UcetAsync(db);
        var kod = await kody.VystavAsync(lod.Id, kapitan.Id, default, stropUctu: 1);
        var token = (await kody.ZamluvAsync(kod.Kod, default)).Zamluveni!.Token;

        // Vyplnění účtu trvalo déle než platnost kódu — místo pořád čeká.
        hodiny.Ted += Kody.Platnost + TimeSpan.FromMinutes(10);
        var novy = await UcetAsync(db);
        var (pripojeni, chyba) = await kody.PripojZamluvenimAsync(token, novy.Id, default);

        Assert.Null(chyba);
        Assert.Equal(RoleKLodi.Posadka, pripojeni!.Role);
        Assert.False(pripojeni.JizBylo);

        // Tentýž účet podruhé (obnovená stránka): „už bylo", ne chyba.
        var (znovu, _) = await kody.PripojZamluvenimAsync(token, novy.Id, default);
        Assert.True(znovu!.JizBylo);

        // Cizí účet s tímtéž tokenem nic nedostane.
        var cizi = await UcetAsync(db);
        var (_, chybaCizi) = await kody.PripojZamluvenimAsync(token, cizi.Id, default);
        Assert.Equal(Kody.ZamluveniPropadlo, chybaCizi);
        Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == lod.Id && v.UzivatelId == cizi.Id));
    }

    /// <summary>
    /// <b>Existující účet místo ve stropu nebere</b> (konzilium posádky,
    /// „Co se zapomene" 3-ux). Člověk zamluví místo, pak na webu zvolí „Už
    /// máš účet? Přihlas se" — účet nezaložil, takže druhý člen posádky bez
    /// účtu musí místo dostat, ne větu „Kód už použil někdo jiný".
    /// </summary>
    [Fact]
    public async Task Zamluveni_existujicim_uctem_nebere_misto_ve_stropu()
    {
        var (db, kody, hodiny) = Sluzby();
        var lod = await LodAsync(db);
        var kapitan = await UcetAsync(db);
        var stary = await UcetAsync(db, hodiny.Ted - TimeSpan.FromDays(30));
        var kod = await kody.VystavAsync(lod.Id, kapitan.Id, default, stropUctu: 1);

        var token = (await kody.ZamluvAsync(kod.Kod, default)).Zamluveni!.Token;
        hodiny.Ted += TimeSpan.FromMinutes(2);
        var (pripojeni, chyba) = await kody.PripojZamluvenimAsync(token, stary.Id, default);
        Assert.Null(chyba);
        Assert.False(pripojeni!.JizBylo);

        // Druhý člen posádky, bez účtu: místo je pořád volné.
        var druhy = await kody.ZamluvAsync(kod.Kod, default);
        Assert.NotNull(druhy.Zamluveni);

        // Ten založí účet až teď — a místo tím spotřebuje.
        hodiny.Ted += TimeSpan.FromMinutes(2);
        var novy = await UcetAsync(db, hodiny.Ted);
        var (_, chybaNoveho) = await kody.PripojZamluvenimAsync(druhy.Zamluveni!.Token, novy.Id, default);
        Assert.Null(chybaNoveho);
        Assert.Equal("vycerpan", (await kody.ZamluvAsync(kod.Kod, default)).Chyba);
    }

    [Fact]
    public async Task Propadle_zamluveni_vrati_misto()
    {
        var (db, kody, hodiny) = Sluzby();
        var lod = await LodAsync(db);
        var kapitan = await UcetAsync(db);
        var kod = await kody.VystavAsync(lod.Id, kapitan.Id, default, stropUctu: 1);
        var token = (await kody.ZamluvAsync(kod.Kod, default)).Zamluveni!.Token;

        hodiny.Ted += Kody.PlatnostZamluveni + TimeSpan.FromSeconds(1);
        var (_, chyba) = await kody.PripojZamluvenimAsync(token, (await UcetAsync(db)).Id, default);
        Assert.Equal(Kody.ZamluveniPropadlo, chyba);

        // Kód samotný už mezitím vypršel, ale místo je volné — kapitán
        // vystaví nový kód a ten projde.
        var novyKod = await kody.VystavAsync(lod.Id, kapitan.Id, default, stropUctu: 1);
        Assert.NotNull((await kody.ZamluvAsync(novyKod.Kod, default)).Zamluveni);
    }

    [Fact]
    public async Task Endpoint_bez_tokenu_webu_odmita()
    {
        using var klient = fixture.CreateClient();
        var bez = await klient.PostAsJsonAsync("/vstup/kod", new { kod = "ABCDEF" });
        Assert.Equal(HttpStatusCode.Unauthorized, bez.StatusCode);

        var pozadavek = new HttpRequestMessage(HttpMethod.Post, "/vstup/kod")
        {
            Content = JsonContent.Create(new { kod = "ABCDEF" }),
        };
        pozadavek.Headers.Add("X-Web-Token", PostgresFixture.WebToken);
        var s = await klient.SendAsync(pozadavek);
        Assert.Equal(HttpStatusCode.OK, s.StatusCode);
        var v = await s.Content.ReadFromJsonAsync<ZamluveniVysledek>();
        Assert.Equal("neplatny", v!.Chyba);
    }
}
