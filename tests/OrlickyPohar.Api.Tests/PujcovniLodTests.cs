using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Půjčovní loď nemá trvalý přístup</b> (konzilium půjčovní lodi, ZAVER
/// body 4, 5 a 8). Test sabotáží na každou ze sedmi cest, kudy vazba
/// k lodi vzniká — jednou aplikací, jednou obejitím aplikace přímým
/// zápisem, který musí odmítnout trigger z migrace. K tomu úklid při
/// zapnutí značky a stálý klíč.
/// <para>
/// Patří k databázi: pojistka je trigger a úklid stojí na transakci se
/// zámkem lodi. In-memory provider by neověřil ani jedno.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PujcovniLodTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private sealed record Rocnik(int SerieId, int ZavodId, int LodId, int PrihlaskaId, int MajitelId, int KormidelnikId);

    /// <summary>
    /// Ročník s lodí Racek: majitel Půjčovna (osoba „novak“), na regatě ji
    /// kormidluje Svoboda. <paramref name="pujcovni"/> nastaví značku rovnou
    /// v datech — bez úklidu, protože u nové lodi není co uklízet.
    /// </summary>
    private async Task<Rocnik> RocnikAsync(string slug, bool pujcovni = true)
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug,
            Nazev: $"Pohár {slug}",
            Rok: 2026,
            Kategorie: [new("Race", 1)],
            Osoby: [new("novak", $"Půjčovna {slug}", "Orlík"), new("svoboda", "Petr", $"Svoboda{slug}")],
            Lode: [new("racek", $"Racek {slug}", "CZE 9", "Fireball", "novak")],
            Prihlasky: [new("racek", "Race")],
            Zavody:
            [
                new(Slug: "zahajeni", Nazev: "Zahájení", Datum: new DateOnly(2026, 4, 25), Poradi: 1,
                    Ucasti: [new("racek", "svoboda", null)], Rozjizdky: []),
            ]), Json);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);

        return await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var p = await db.Prihlasky.Include(x => x.Lod).SingleAsync(x => x.Serie!.Slug == slug);
            if (pujcovni)
            {
                p.Lod!.Pujcovni = true;
                await db.SaveChangesAsync();
            }
            var ucast = await db.Ucasti.SingleAsync(u => u.PrihlaskaId == p.Id);
            return new Rocnik(p.SerieId, ucast.ZavodId, p.LodId, p.Id, p.Lod!.MajitelId, ucast.KormidelnikId!.Value);
        });
    }

    private async Task<T> VeScope<T>(Func<IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider);
    }

    private Task<Uzivatel> UcetAsync(string subjekt) => VeScope(sp =>
        sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
            TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", $"{subjekt}@priklad.cz",
            TimeProvider.System, default));

    private Task<List<VazbaKLodi>> VazbyAsync(int lodId) => VeScope(sp =>
        sp.GetRequiredService<AppDbContext>().VazbyKLodim.Where(v => v.LodId == lodId).ToListAsync());

    /// <summary>Trvalá vazba = cokoliv jiného než sledování.</summary>
    private async Task ZadnaTrvalaVazbaAsync(int lodId) =>
        Assert.DoesNotContain(await VazbyAsync(lodId), v => v.Role != RoleKLodi.Fanousek);

    /// <summary>
    /// Přímý zápis vazby mimo aplikaci — tvar, jakým by ji založila daná
    /// cesta. Musí ho odmítnout trigger.
    /// </summary>
    private async Task PrimyZapisOdmitnutAsync(int lodId, Guid uzivatel, RoleKLodi role, PuvodVazby puvod)
    {
        var vyjimka = await Assert.ThrowsAsync<DbUpdateException>(() => VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            db.VazbyKLodim.Add(new VazbaKLodi
            {
                LodId = lodId, UzivatelId = uzivatel, Role = role, Puvod = puvod,
                VzniklaV = DateTimeOffset.UtcNow,
            });
            return await db.SaveChangesAsync();
        }));
        var pg = Assert.IsType<PostgresException>(vyjimka.InnerException);
        Assert.Equal(PostgresErrorCodes.CheckViolation, pg.SqlState);
        Assert.Equal("pujcovni_bez_vazby", pg.ConstraintName);
        await ZadnaTrvalaVazbaAsync(lodId);
    }

    // --- Sedm cest -----------------------------------------------------------

    [Fact]
    public async Task Cesta1_kapitan_u_stolu_odmitne_a_primy_zapis_taky()
    {
        const string slug = "pujcovni-u-stolu";
        var r = await RocnikAsync(slug);
        var poradatel = await UcetAsync($"{slug}-poradatel");
        await VeScope(async sp =>
        {
            await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                r.SerieId, r.ZavodId, poradatel.Email!, Role.Organizator, default);
            return 0;
        });

        var odpoved = await fixture.KlientJako($"{slug}-poradatel").PostAsJsonAsync(
            $"/sprava/serie/{slug}/zastavky/zahajeni/lode/{r.PrihlaskaId}/kapitan-u-stolu",
            new KapitanUStoluVstup($"{slug}-novy", "novy@priklad.cz"), Json);

        Assert.Equal(HttpStatusCode.BadRequest, odpoved.StatusCode);
        Assert.Contains(KapitanUStoluSprava.Pujcovni, await odpoved.Content.ReadAsStringAsync());
        await ZadnaTrvalaVazbaAsync(r.LodId);
        // Účet se nezaložil: celé je to jedna transakce.
        Assert.False(await VeScope(sp => sp.GetRequiredService<AppDbContext>().Vazby
            .AnyAsync(v => v.Subject == $"{slug}-novy")));

        await PrimyZapisOdmitnutAsync(r.LodId, poradatel.Id, RoleKLodi.Kapitan, PuvodVazby.UStolu);
    }

    [Fact]
    public async Task Cesta2_spravce_kapitana_neurci_ani_nepovysi()
    {
        const string slug = "pujcovni-urceni";
        var r = await RocnikAsync(slug);
        var kdo = await UcetAsync($"{slug}-kdo");
        var spravce = await UcetAsync($"{slug}-spravce");

        Assert.Equal(Pujcovny.Pujcovni, await VeScope(sp => sp.GetRequiredService<KapitanstviSprava>()
            .UrciKapitanaAsync(r.LodId, kdo.Id, spravce.Id, default)));

        // Fanoušek smí být; povýšit ho ale nejde ani aplikací, ani přímým zápisem.
        var vazbaId = await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var v = new VazbaKLodi
            {
                LodId = r.LodId, UzivatelId = kdo.Id, Role = RoleKLodi.Fanousek,
                Puvod = PuvodVazby.Rucne, VzniklaV = DateTimeOffset.UtcNow,
            };
            db.VazbyKLodim.Add(v);
            await db.SaveChangesAsync();
            return v.Id;
        });
        Assert.Equal(Pujcovny.Pujcovni, await VeScope(sp => sp.GetRequiredService<KapitanstviSprava>()
            .ZmenRoliAsync(r.LodId, vazbaId, RoleKLodi.Posadka, spravce.Id, default)));

        var vyjimka = await Assert.ThrowsAsync<PostgresException>(() => VeScope(sp =>
            sp.GetRequiredService<AppDbContext>().Database.ExecuteSqlAsync(
                $"UPDATE \"VazbyKLodim\" SET \"Role\" = 2 WHERE \"Id\" = {vazbaId}")));
        Assert.Equal("pujcovni_bez_vazby", vyjimka.ConstraintName);

        await PrimyZapisOdmitnutAsync(r.LodId, spravce.Id, RoleKLodi.Kapitan, PuvodVazby.Rucne);
    }

    [Fact]
    public async Task Cesta3_narok_nejde_podat_ani_prijmout()
    {
        const string slug = "pujcovni-narok";
        var r = await RocnikAsync(slug);
        var zadatel = await UcetAsync($"{slug}-zadatel");
        var rozhodl = await UcetAsync($"{slug}-rozhodl");

        Assert.Equal(Pujcovny.Pujcovni, await VeScope(sp => sp.GetRequiredService<NarokySprava>()
            .PodejAsync(zadatel.Id, new NarokVstup(r.LodId, "jedu na ní"), default)));

        // Nárok, který tu ležel dřív než značka (obejde podání).
        var narokId = await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var n = new NarokNaLod { LodId = r.LodId, UzivatelId = zadatel.Id, PodanV = DateTimeOffset.UtcNow };
            db.Naroky.Add(n);
            await db.SaveChangesAsync();
            return n.Id;
        });
        Assert.Equal(Pujcovny.Pujcovni, await VeScope(sp => sp.GetRequiredService<NarokySprava>()
            .RozhodniAsync(r.LodId, narokId, true, rozhodl.Id, default)));
        await ZadnaTrvalaVazbaAsync(r.LodId);

        await PrimyZapisOdmitnutAsync(r.LodId, zadatel.Id, RoleKLodi.Posadka, PuvodVazby.Narok);
    }

    [Fact]
    public async Task Cesta4_kod_ani_zamluveni_k_lodi_nepripoji()
    {
        const string slug = "pujcovni-kod";
        var r = await RocnikAsync(slug);
        var kdo = await UcetAsync($"{slug}-kdo");
        var vystavil = await UcetAsync($"{slug}-vystavil");

        // Kód a zamluvení, které vznikly obejitím vystavení.
        var (kod, token) = await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var k = new PripojovaciKod
            {
                LodId = r.LodId, Kod = Kody.Novy(), VystavilId = vystavil.Id,
                VystavenV = DateTimeOffset.UtcNow, PlatiDo = DateTimeOffset.UtcNow.AddHours(1), StropUctu = 2,
            };
            db.PripojovaciKody.Add(k);
            var t = $"zamluveni-{slug}";
            db.ZamluveniKodu.Add(new ZamluveniKodu
            {
                Kod = k, Otisk = KodySprava.OtiskTokenu(t),
                Vzniklo = DateTimeOffset.UtcNow, PlatiDo = DateTimeOffset.UtcNow.AddHours(1),
            });
            await db.SaveChangesAsync();
            return (k.Kod, t);
        });

        Assert.Equal(Pujcovny.Pujcovni, (await VeScope(sp => sp.GetRequiredService<KodySprava>()
            .PripojAsync(kod, kdo.Id, default))).Chyba);
        Assert.Equal(Pujcovny.Pujcovni, (await VeScope(sp => sp.GetRequiredService<KodySprava>()
            .PripojZamluvenimAsync(token, kdo.Id, default))).Chyba);
        Assert.Equal("neplatny", (await VeScope(sp => sp.GetRequiredService<KodySprava>()
            .ZamluvAsync(kod, default))).Chyba);
        await ZadnaTrvalaVazbaAsync(r.LodId);

        await PrimyZapisOdmitnutAsync(r.LodId, kdo.Id, RoleKLodi.Posadka, PuvodVazby.Kod);
    }

    [Fact]
    public async Task Cesta5_parovani_kormidelnikovi_nic_a_majiteli_jen_sledovani()
    {
        const string slug = "pujcovni-parovani";
        var r = await RocnikAsync(slug);
        var kormidelnik = await UcetAsync($"{slug}-kormidelnik");
        var pujcovna = await UcetAsync($"{slug}-pujcovna");

        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            db.Add(new KontaktOsoby { OsobaId = r.KormidelnikId, Email = kormidelnik.Email, ZadanoV = DateTimeOffset.UtcNow });
            db.Add(new KontaktOsoby { OsobaId = r.MajitelId, Email = pujcovna.Email, ZadanoV = DateTimeOffset.UtcNow });
            return await db.SaveChangesAsync();
        });

        await VeScope(async sp =>
        {
            var parovani = sp.GetRequiredService<Parovani>();
            await parovani.PodleEmailuAsync(kormidelnik.Id, kormidelnik.Email, default);
            return await parovani.PodleEmailuAsync(pujcovna.Id, pujcovna.Email, default);
        });

        var vazby = await VazbyAsync(r.LodId);
        Assert.DoesNotContain(vazby, v => v.UzivatelId == kormidelnik.Id);
        Assert.Equal(RoleKLodi.Fanousek, Assert.Single(vazby, v => v.UzivatelId == pujcovna.Id).Role);

        await PrimyZapisOdmitnutAsync(r.LodId, kormidelnik.Id, RoleKLodi.Kapitan, PuvodVazby.Email);
    }

    [Fact]
    public async Task Cesta6_registrace_pujcovni_lod_odmitne()
    {
        const string slug = "pujcovni-registrace";
        var r = await RocnikAsync(slug);
        var kdo = await UcetAsync($"{slug}-kdo");

        var (_, chyba) = await VeScope(sp => RegistraceLodi.RegistrujAsync(
            sp.GetRequiredService<AppDbContext>(), DateTimeOffset.UtcNow, kdo.Id, r.SerieId,
            new RegistraceLodiVstup("Jan", "Nájemník", null, $"Racek {slug}", "Race"), default));

        Assert.Equal(Pujcovny.PujcovniMajitel, chyba);
        await ZadnaTrvalaVazbaAsync(r.LodId);

        await PrimyZapisOdmitnutAsync(r.LodId, kdo.Id, RoleKLodi.Majitel, PuvodVazby.Registrace);
    }

    [Fact]
    public async Task Cesta7_prevzeti_nejde_zadat_ani_schvalit()
    {
        const string slug = "pujcovni-prevzeti";
        var r = await RocnikAsync(slug);
        var kdo = await UcetAsync($"{slug}-kdo");
        var rozhodci = await UcetAsync($"{slug}-rozhodci");

        var (_, chyba) = await VeScope(sp => PrevzetiLodi.ZadejAsync(
            sp.GetRequiredService<AppDbContext>(), DateTimeOffset.UtcNow, kdo.Id, r.SerieId,
            new PrevzetiLodiVstup("Jan", "Nájemník", null, $"Racek {slug}", "Race"), default));
        Assert.Equal(Pujcovny.PujcovniMajitel, chyba);

        // Převzetí podané dřív, než loď dostala značku.
        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            db.Osoby.Add(new Osoba { Jmeno = "Jan", Prijmeni = $"Nájemník{slug}", UserId = kdo.Id });
            db.Naroky.Add(new NarokNaLod
            {
                LodId = r.LodId, UzivatelId = kdo.Id, Prevzeti = true, PodanV = DateTimeOffset.UtcNow,
            });
            return await db.SaveChangesAsync();
        });
        Assert.Equal(Pujcovny.PujcovniMajitel, await VeScope(sp => PrevzetiLodi.RozhodniAsync(
            sp.GetRequiredService<AppDbContext>(), DateTimeOffset.UtcNow, r.LodId, true, rozhodci.Id, default)));

        var lod = await VeScope(sp => sp.GetRequiredService<AppDbContext>().Lode.SingleAsync(l => l.Id == r.LodId));
        Assert.Equal(r.MajitelId, lod.MajitelId);
        await ZadnaTrvalaVazbaAsync(r.LodId);

        await PrimyZapisOdmitnutAsync(r.LodId, kdo.Id, RoleKLodi.Majitel, PuvodVazby.Narok);
    }

    // --- Stálý klíč ----------------------------------------------------------

    [Fact]
    public async Task Staly_klic_k_pujcovni_lodi_je_409_a_primy_zapis_odmitne_trigger()
    {
        const string slug = "pujcovni-staly-klic";
        var r = await RocnikAsync(slug);
        var kdo = await UcetAsync($"{slug}-kdo");

        var odpoved = await fixture.KlientJako($"{slug}-kdo").PostAsJsonAsync(
            $"/ja/lode/{r.LodId}/klice", new { jmeno = "Eva" }, Json);
        Assert.Equal(HttpStatusCode.Conflict, odpoved.StatusCode);
        Assert.Contains(KliceSprava.PujcovniBezStalehoKlice, await odpoved.Content.ReadAsStringAsync());

        var vyjimka = await Assert.ThrowsAsync<DbUpdateException>(() => VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            db.Klice.Add(new KlicLodi
            {
                LodId = r.LodId, Otisk = $"otisk-{slug}", VydalUcetId = kdo.Id, VydanV = DateTimeOffset.UtcNow,
            });
            return await db.SaveChangesAsync();
        }));
        Assert.Equal("pujcovni_bez_staleho_klice",
            Assert.IsType<PostgresException>(vyjimka.InnerException).ConstraintName);

        // Klíč na regatu (s koncem platnosti) projde — ten je pro půjčovní loď ten pravý.
        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            db.Klice.Add(new KlicLodi
            {
                LodId = r.LodId, Otisk = $"otisk-regata-{slug}", VydalUcetId = kdo.Id,
                VydanV = DateTimeOffset.UtcNow, ZavodId = r.ZavodId, PlatiDo = DateTimeOffset.UtcNow.AddDays(1),
            });
            return await db.SaveChangesAsync();
        });
    }

    // --- Úklid při zapnutí značky -------------------------------------------

    [Fact]
    public async Task Zapnuti_znacky_uklidi_klice_vazby_kody_a_naroky_a_parovani_nic_nevrati()
    {
        const string slug = "pujcovni-uklid";
        var r = await RocnikAsync(slug, pujcovni: false);
        var kapitan = await UcetAsync($"{slug}-kapitan");
        var posadka = await UcetAsync($"{slug}-posadka");
        var majitel = await UcetAsync($"{slug}-majitel");
        var zadatel = await UcetAsync($"{slug}-zadatel");
        var spravce = await UcetAsync($"{slug}-spravce");
        await VeScope(async sp =>
        {
            await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                r.SerieId, null, spravce.Email!, Role.Spravce, default);
            var db = sp.GetRequiredService<AppDbContext>();
            var ted = DateTimeOffset.UtcNow;
            // Dnešní trvalý kapitán od stolu, posádka a majitel s účtem.
            db.VazbyKLodim.AddRange(
                new VazbaKLodi { LodId = r.LodId, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan, Puvod = PuvodVazby.UStolu, VzniklaV = ted },
                new VazbaKLodi { LodId = r.LodId, UzivatelId = posadka.Id, Role = RoleKLodi.Posadka, Puvod = PuvodVazby.Kod, VzniklaV = ted },
                new VazbaKLodi { LodId = r.LodId, UzivatelId = majitel.Id, Role = RoleKLodi.Majitel, Puvod = PuvodVazby.Email, VzniklaV = ted });
            db.Add(new KontaktOsoby { OsobaId = r.KormidelnikId, Email = kapitan.Email, ZadanoV = ted });
            db.Add(new KontaktOsoby { OsobaId = r.MajitelId, Email = majitel.Email, ZadanoV = ted });
            db.Naroky.Add(new NarokNaLod { LodId = r.LodId, UzivatelId = zadatel.Id, PodanV = ted });
            return await db.SaveChangesAsync();
        });

        // Posádka vydá klíč dalšímu telefonu; kapitán nechá ležet pozvánku a kód.
        var (klic, pozvanka, kod) = await VeScope(async sp =>
        {
            var klice = sp.GetRequiredService<KliceSprava>();
            var p = await klice.PozviAsync(r.LodId, posadka.Id, "Eva", default);
            var u = await klice.ZkusUplatnitAsync(p.Kod, default);
            Assert.Null(u.Duvod);
            var lezi = await klice.PozviAsync(r.LodId, kapitan.Id, "Ota", default);
            var k = await sp.GetRequiredService<KodySprava>().VystavAsync(r.LodId, kapitan.Id, default, 1);
            return (u.Uplatneni!.Klic, lezi.Kod, k.Kod);
        });
        Assert.NotNull(await VeScope(sp => sp.GetRequiredService<KliceSprava>().OverAsync(klic, default)));

        var klient = fixture.KlientJako($"{slug}-spravce");
        var odpoved = await klient.PutAsJsonAsync($"/sprava/serie/{slug}/lode/{r.LodId}/pujcovni",
            new PujcovniVstup(true), Json);
        Assert.Equal(HttpStatusCode.NoContent, odpoved.StatusCode);

        // Klíč posádky neprojde, pozvánka ani kód nic neudělají.
        Assert.Null(await VeScope(sp => sp.GetRequiredService<KliceSprava>().OverAsync(klic, default)));
        Assert.NotNull((await VeScope(sp => sp.GetRequiredService<KliceSprava>().ZkusUplatnitAsync(pozvanka, default))).Duvod);
        Assert.NotNull((await VeScope(sp => sp.GetRequiredService<KodySprava>().PripojAsync(kod, zadatel.Id, default))).Chyba);

        var vazby = await VazbyAsync(r.LodId);
        Assert.Equal(RoleKLodi.Fanousek, Assert.Single(vazby).Role);
        Assert.Equal(majitel.Id, vazby[0].UzivatelId);

        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            // Každé odebrání v historii s Nova = null.
            var zmeny = await db.ZmenyRoli.Where(z => z.LodId == r.LodId).ToListAsync();
            Assert.Contains(zmeny, z => z.UzivatelId == kapitan.Id && z.Predchozi == RoleKLodi.Kapitan && z.Nova == null && z.ZmenilId == spravce.Id);
            Assert.Contains(zmeny, z => z.UzivatelId == posadka.Id && z.Predchozi == RoleKLodi.Posadka && z.Nova == null);
            Assert.Contains(zmeny, z => z.UzivatelId == majitel.Id && z.Nova == RoleKLodi.Fanousek);
            // Čekající nárok zamítnutý.
            var narok = await db.Naroky.SingleAsync(n => n.LodId == r.LodId);
            Assert.NotNull(narok.RozhodnutoV);
            Assert.False(narok.Prijat);
            // Záznam kdo a kdy.
            var lod = await db.Lode.SingleAsync(l => l.Id == r.LodId);
            Assert.True(lod.Pujcovni);
            Assert.Equal(spravce.Id, lod.PujcovniZmenilId);
            Assert.NotNull(lod.PujcovniZmenenoV);
            return 0;
        });

        // Přihlášení kapitána (kormidelník účasti) i majitele vazbu nevrátí.
        await VeScope(async sp =>
        {
            var parovani = sp.GetRequiredService<Parovani>();
            await parovani.PodleEmailuAsync(kapitan.Id, kapitan.Email, default);
            return await parovani.PodleEmailuAsync(majitel.Id, majitel.Email, default);
        });
        await ZadnaTrvalaVazbaAsync(r.LodId);

        // Správa vidí značku i kdo ji dal.
        var lode = await klient.GetFromJsonAsync<List<LodSpravaDto>>($"/sprava/serie/{slug}/lode", Json);
        var racek = Assert.Single(lode!);
        Assert.True(racek.Pujcovni);
        Assert.Equal($"Účet {slug}-spravce", racek.PujcovniZmenil);

        // Sundání značky nic neoživí.
        odpoved = await klient.PutAsJsonAsync($"/sprava/serie/{slug}/lode/{r.LodId}/pujcovni",
            new PujcovniVstup(false), Json);
        Assert.Equal(HttpStatusCode.NoContent, odpoved.StatusCode);
        Assert.Null(await VeScope(sp => sp.GetRequiredService<KliceSprava>().OverAsync(klic, default)));
        await ZadnaTrvalaVazbaAsync(r.LodId);
    }

    [Fact]
    public async Task Znacku_nastavi_jen_spravce_rocniku()
    {
        const string slug = "pujcovni-jen-spravce";
        var r = await RocnikAsync(slug, pujcovni: false);
        var poradatel = await UcetAsync($"{slug}-poradatel");
        await VeScope(async sp =>
        {
            await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                r.SerieId, r.ZavodId, poradatel.Email!, Role.Organizator, default);
            return 0;
        });

        var odpoved = await fixture.KlientJako($"{slug}-poradatel").PutAsJsonAsync(
            $"/sprava/serie/{slug}/lode/{r.LodId}/pujcovni", new PujcovniVstup(true), Json);
        Assert.Equal(HttpStatusCode.Forbidden, odpoved.StatusCode);
    }

    /// <summary>
    /// Pojistka i pro značku samu: zapnout ji nad trvalou vazbou nejde ani
    /// přímým zápisem — úklid musí být první.
    /// </summary>
    [Fact]
    public async Task Znacku_nad_trvalou_vazbou_odmitne_trigger()
    {
        const string slug = "pujcovni-bez-uklidu";
        var r = await RocnikAsync(slug, pujcovni: false);
        var kapitan = await UcetAsync($"{slug}-kapitan");
        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            db.VazbyKLodim.Add(new VazbaKLodi
            {
                LodId = r.LodId, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan,
                Puvod = PuvodVazby.UStolu, VzniklaV = DateTimeOffset.UtcNow,
            });
            return await db.SaveChangesAsync();
        });

        var vyjimka = await Assert.ThrowsAsync<PostgresException>(() => VeScope(sp =>
            sp.GetRequiredService<AppDbContext>().Database.ExecuteSqlAsync(
                $"UPDATE \"Lode\" SET \"Pujcovni\" = true WHERE \"Id\" = {r.LodId}")));
        Assert.Equal("pujcovni_az_po_uklidu", vyjimka.ConstraintName);
    }

    // --- První přihlášení lodi z půjčovny -----------------------------------

    [Fact]
    public async Task Registrace_z_pujcovny_da_lodi_znacku_a_majitele_pujcovnu_bez_vazby()
    {
        const string slug = "pujcovni-nova-registrace";
        var r = await RocnikAsync(slug, pujcovni: false);
        var kdo = await UcetAsync($"{slug}-kdo");

        var (vysledek, chyba) = await VeScope(sp => RegistraceLodi.RegistrujAsync(
            sp.GetRequiredService<AppDbContext>(), DateTimeOffset.UtcNow, kdo.Id, r.SerieId,
            new RegistraceLodiVstup("Jan", "Nájemník", null, $"Ťuk {slug}", "Race",
                Pujcovna: $"Lodě Orlík {slug}"), default));
        Assert.Null(chyba);
        Assert.NotNull(vysledek);

        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var lod = await db.Lode.Include(l => l.Majitel).SingleAsync(l => l.Nazev == $"Ťuk {slug}");
            Assert.True(lod.Pujcovni);
            Assert.Equal($"Lodě Orlík {slug}", lod.Majitel!.Jmeno);
            Assert.Equal("", lod.Majitel.Prijmeni);
            Assert.Null(lod.Majitel.UserId);
            Assert.Equal(kdo.Id, lod.PujcovniZmenilId);
            Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == lod.Id));
            return 0;
        });

        // Veřejné čtení ročníku značku vydá (loď čeká na schválení, takže v seznamu
        // ročníku ještě není — stačí, že stávající loď nese false).
        var serie = await fixture.CreateClient().GetFromJsonAsync<SerieDetailDto>($"/serie/{slug}", Json);
        Assert.All(serie!.Prihlasky, p => Assert.False(p.Pujcovni));
    }

    [Fact]
    public async Task Poradatel_prihlasi_novou_lod_z_pujcovny_jen_nazvem_pujcovny()
    {
        const string slug = "pujcovni-nova-zastavka";
        var r = await RocnikAsync(slug, pujcovni: false);
        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var zavod = await db.Zavody.SingleAsync(z => z.Id == r.ZavodId);
            zavod.Stav = StavZavodu.Vypsany;
            // Zápis u stolu se schválením (PL8).
            zavod.PoradatelZapisujeVysledky = true;
            return await db.SaveChangesAsync();
        });

        var (_, _, chyba, _) = await VeScope(sp => sp.GetRequiredService<PrihlaskySprava>().PrihlasAsync(
            r.ZavodId, new PrihlaseniVstup(
                NovaLod: new NovaLodVstup($"Ťuk {slug}", "Race", "", "", Pujcovna: $"Lodě Orlík {slug}"),
                Potvrzeno: true), default));
        Assert.Null(chyba);

        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var lod = await db.Lode.Include(l => l.Majitel).SingleAsync(l => l.Nazev == $"Ťuk {slug}");
            Assert.True(lod.Pujcovni);
            Assert.Equal($"Lodě Orlík {slug}", lod.Majitel!.Jmeno);
            Assert.Equal("", lod.Majitel.Prijmeni);
            return 0;
        });

        var serie = await fixture.CreateClient().GetFromJsonAsync<SerieDetailDto>($"/serie/{slug}", Json);
        var tuk = Assert.Single(serie!.Prihlasky, p => p.Lod == $"Ťuk {slug}");
        Assert.True(tuk.Pujcovni);
        Assert.Equal($"Lodě Orlík {slug}", tuk.Majitel);
    }
}
