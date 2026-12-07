using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Vstup;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Limity vstupu (konzilium vstup návštěvníka, ZAVER bod 7) proti
/// skutečnému Postgresu: stojí na transakčním zámku a počítání v tabulce.
/// Databázi sdílí celá kolekce, proto má každý test vlastní IP, adresu
/// a vlastní hodinu — globální strop účtů by jinak viděl cizí zápisy.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class LimitVstupuTests(PostgresFixture fixture)
{
    private AppDbContext Db() => fixture.Services.CreateScope().ServiceProvider.GetRequiredService<AppDbContext>();

    private static void Odeslano(AppDbContext db, string email, DateTimeOffset ted)
    {
        db.PokusyOVstup.AddRange(
            new PokusOVstup { Druh = DruhPokusu.Email, Klic = LimitVstupu.Otisk(email), Cas = ted },
            new PokusOVstup { Druh = DruhPokusu.Ucet, Klic = "", Cas = ted });
        db.SaveChanges();
    }

    [Fact]
    public async Task Jedenacty_pokus_z_jedne_ip_za_hodinu_neprojde()
    {
        var db = Db();
        var ted = new DateTimeOffset(2031, 1, 1, 10, 0, 0, TimeSpan.Zero);
        for (var i = 0; i < LimitVstupu.NejvicZIp; i++)
            Assert.True((await LimitVstupu.RozhodniAsync(db, "203.0.113.10", $"a{i}@ip.test", ted.AddSeconds(i), default)).Smi);

        var vysledek = await LimitVstupu.RozhodniAsync(db, "203.0.113.10", "dalsi@ip.test", ted.AddMinutes(5), default);
        Assert.False(vysledek.Smi);
        Assert.Equal("ip", vysledek.Duvod);

        // Po hodině zase smí — okno je klouzavé, ne zámek navždy.
        Assert.True((await LimitVstupu.RozhodniAsync(db, "203.0.113.10", "pozdeji@ip.test", ted.AddMinutes(61), default)).Smi);
    }

    [Fact]
    public async Task Na_adresu_jde_jeden_mail_za_den_a_nezalezi_na_velikosti_pismen()
    {
        var db = Db();
        var ted = new DateTimeOffset(2031, 2, 1, 10, 0, 0, TimeSpan.Zero);
        Assert.True((await LimitVstupu.RozhodniAsync(db, "203.0.113.20", "Kapitan@Mail.test", ted, default)).Smi);
        Odeslano(db, "Kapitan@Mail.test", ted);

        var znovu = await LimitVstupu.RozhodniAsync(db, "203.0.113.21", " kapitan@mail.test ", ted.AddHours(3), default);
        Assert.False(znovu.Smi);
        Assert.Equal("email", znovu.Duvod);
        Assert.True((await LimitVstupu.RozhodniAsync(db, "203.0.113.21", "kapitan@mail.test", ted.AddHours(25), default)).Smi);
    }

    [Fact]
    public async Task Nepovedeny_pokus_adresu_nezamkne()
    {
        // Slabé heslo: web se zeptal, poskytovatel účet nezaložil, `odeslano`
        // nepřišlo. Druhý pokus s opraveným heslem musí projít.
        var db = Db();
        var ted = new DateTimeOffset(2031, 3, 1, 10, 0, 0, TimeSpan.Zero);
        Assert.True((await LimitVstupu.RozhodniAsync(db, "203.0.113.30", "slabe@heslo.test", ted, default)).Smi);
        Assert.True((await LimitVstupu.RozhodniAsync(db, "203.0.113.30", "slabe@heslo.test", ted.AddMinutes(1), default)).Smi);
    }

    [Fact]
    public async Task Dvacet_uctu_za_hodinu_celkem_staci_i_kdyz_se_meni_adresy()
    {
        var db = Db();
        var ted = new DateTimeOffset(2031, 4, 1, 10, 0, 0, TimeSpan.Zero);
        for (var i = 0; i < LimitVstupu.NejvicUctu; i++) Odeslano(db, $"u{i}@vsichni.test", ted.AddSeconds(i));

        var vysledek = await LimitVstupu.RozhodniAsync(db, "203.0.113.40", "novy@vsichni.test", ted.AddMinutes(10), default);
        Assert.False(vysledek.Smi);
        Assert.Equal("vsichni", vysledek.Duvod);
    }

    [Fact]
    public async Task Endpoint_bez_tokenu_odmitne()
    {
        var odpoved = await fixture.CreateClient().PostAsJsonAsync("/vstup/pokus", new PokusVstup("203.0.113.50", "x@y.test"));
        Assert.Equal(HttpStatusCode.Unauthorized, odpoved.StatusCode);
    }

    [Fact]
    public async Task Endpoint_s_tokenem_odpovi_a_zapise_ip()
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add(LimitVstupu.Hlavicka, PostgresFixture.WebToken);
        var odpoved = await klient.PostAsJsonAsync("/vstup/pokus", new PokusVstup("203.0.113.60", "endpoint@vstup.test"));
        odpoved.EnsureSuccessStatusCode();
        Assert.True((await odpoved.Content.ReadFromJsonAsync<PokusVysledek>())!.Smi);
        Assert.True(await Db().PokusyOVstup.AnyAsync(p => p.Druh == DruhPokusu.Ip && p.Klic == "203.0.113.60"));
    }

    [Fact]
    public async Task Ucet_s_lodi_nebo_roli_neni_bez_lodi_a_cerstvy_taky_ne()
    {
        var db = Db();
        var ted = DateTimeOffset.UtcNow;
        var sirotek = new Features.Identita.Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Sirotek", ZalozenV = ted.AddDays(-30) };
        var cerstvy = new Features.Identita.Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Čerstvý", ZalozenV = ted.AddDays(-1) };
        var sRoli = new Features.Identita.Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Správce", ZalozenV = ted.AddDays(-30) };
        db.Uzivatele.AddRange(sirotek, cerstvy, sRoli);
        db.Opravneni.Add(new Features.Identita.Opravneni { UzivatelId = sRoli.Id, Role = Features.Identita.Role.Editor });
        await db.SaveChangesAsync();

        var bezLodi = await UctyBezLodi.Dotaz(db, ted).Select(u => u.Id).ToListAsync();
        Assert.Contains(sirotek.Id, bezLodi);
        Assert.DoesNotContain(cerstvy.Id, bezLodi);
        Assert.DoesNotContain(sRoli.Id, bezLodi);
    }

    [Fact]
    public async Task Uklid_smaze_jen_pokusy_starsi_dvou_dnu()
    {
        var db = Db();
        var ted = new DateTimeOffset(2031, 5, 10, 10, 0, 0, TimeSpan.Zero);
        db.PokusyOVstup.AddRange(
            new PokusOVstup { Druh = DruhPokusu.Ip, Klic = "203.0.113.70", Cas = ted.AddDays(-3) },
            new PokusOVstup { Druh = DruhPokusu.Ip, Klic = "203.0.113.71", Cas = ted.AddHours(-1) });
        await db.SaveChangesAsync();

        await UklidVstupu.UklidAsync(db, ted, default);
        Assert.False(await db.PokusyOVstup.AnyAsync(p => p.Klic == "203.0.113.70"));
        Assert.True(await db.PokusyOVstup.AnyAsync(p => p.Klic == "203.0.113.71"));
    }
}
