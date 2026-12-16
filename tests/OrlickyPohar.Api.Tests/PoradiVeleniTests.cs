using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Boje;
using OrlickyPohar.Api.Features.Fotky;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Pravidlo pořadí velení (ST3). Totéž má appka (<c>app/testy/veleni.test.ts</c>);
/// rozejdou-li se, troubí dva telefony, nebo žádný.
/// </summary>
public class PoradiVeleniTests
{
    private static readonly DateTimeOffset T = new(2027, 5, 15, 12, 0, 0, TimeSpan.Zero);

    private static ClenVeleni Clen(
        string jmeno, VrstvaVeleni vrstva, int pridanMin, int znameniS, int? prevzetiS = null) =>
        new(Guid.NewGuid(), jmeno, vrstva, T.AddMinutes(pridanMin), T.AddSeconds(znameniS),
            prevzetiS is { } p ? T.AddSeconds(p) : null);

    [Fact]
    public void Radi_se_podle_role_a_pak_podle_pridani()
    {
        var poradi = PoradiVeleni.Serad([
            Clen("Honza", VrstvaVeleni.Pomocnik, 0, 0),
            Clen("Jana", VrstvaVeleni.Poradatel, 20, 0),
            Clen("Petr", VrstvaVeleni.Pomocnik, -5, 0),
            Clen("Miloš", VrstvaVeleni.Rozhodci, 99, 0),
        ]);
        Assert.Equal(["Miloš", "Jana", "Petr", "Honza"], poradi.Select(c => c.Jmeno));
    }

    [Fact]
    public void Ticho_veleni_nebere_a_zastupce_veli_az_po_klepnuti()
    {
        var milos = Clen("Miloš", VrstvaVeleni.Rozhodci, 0, -300);
        var jana = Clen("Jana", VrstvaVeleni.Poradatel, 0, 0);

        Assert.True(PoradiVeleni.Veli([milos, jana], milos.UzivatelId));
        Assert.False(PoradiVeleni.Veli([milos, jana], jana.UzivatelId));
        Assert.Equal("Miloš", PoradiVeleni.KdoVeli([milos, jana])!.Jmeno);

        var prevzala = jana with { PrevzetiV = T };
        Assert.True(PoradiVeleni.Veli([milos, prevzala], jana.UzivatelId));
        Assert.Equal("Jana", PoradiVeleni.KdoVeli([milos, prevzala])!.Jmeno);

        // Ozval se: velení se vrátilo samo.
        var zpatky = milos with { PosledniZnameniV = T.AddSeconds(5) };
        Assert.False(PoradiVeleni.Veli([zpatky, prevzala], jana.UzivatelId));
        Assert.Equal("Miloš", PoradiVeleni.KdoVeli([zpatky, prevzala])!.Jmeno);
    }

    [Fact]
    public void Prevzit_jde_az_po_minute_ticha_vsech_nad_nim()
    {
        var milos = Clen("Miloš", VrstvaVeleni.Rozhodci, 0, 0);
        var jana = Clen("Jana", VrstvaVeleni.Poradatel, 0, 30);
        var honza = Clen("Honza", VrstvaVeleni.Pomocnik, 0, 70);
        ClenVeleni[] poradi = [milos, jana, honza];

        Assert.Contains("Miloš", PoradiVeleni.ProcNejdePrevzit(poradi, jana.UzivatelId, T.AddSeconds(59)));
        Assert.Null(PoradiVeleni.ProcNejdePrevzit(poradi, jana.UzivatelId, T.AddSeconds(60)));
        Assert.Contains("Jana", PoradiVeleni.ProcNejdePrevzit(poradi, honza.UzivatelId, T.AddSeconds(70)));
    }

    [Fact]
    public void Pomocnik_sam_u_regaty_neveli_dokud_neklepne()
    {
        var honza = Clen("Honza", VrstvaVeleni.Pomocnik, 0, 0);
        Assert.False(PoradiVeleni.Veli([honza], honza.UzivatelId));
        Assert.Null(PoradiVeleni.KdoVeli([honza]));
        Assert.True(PoradiVeleni.Veli([honza with { PrevzetiV = T }], honza.UzivatelId));
    }
}

/// <summary>
/// <b>Velitel vypadne, zástupce převezme, velitel se vrátí</b> (ST3) proti
/// skutečnému PostgreSQL a s časem, který řídí test.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class VeleniPodlePoradiTests(PostgresFixture fixture)
{
    // 13:40 v Praze (léto).
    private static readonly DateTimeOffset T = new(2027, 5, 15, 11, 40, 0, TimeSpan.Zero);

    private sealed class Pole(AppDbContext db, ZastavenyCas cas, IUloziste uloziste, Pobidka pobidka)
    {
        public AppDbContext Db => db;
        public ZastavenyCas Cas => cas;
        public required Rozjizdka R { get; init; }
        public required Guid Milos { get; init; }
        public required Guid Jana { get; init; }
        public required Guid Honza { get; init; }
        public VeleniSprava Veleni { get; } = new(db, cas);

        private ZapisSprava Zapis => new(db, uloziste, cas, new UpozorneniSprava(db, cas), pobidka, Veleni);

        /// <summary>Znamení po patnácti vteřinách od všech vyjmenovaných až do času.</summary>
        public async Task DoAsync(DateTimeOffset kdy, params Guid[] kdo)
        {
            while (cas.Ted < kdy)
            {
                var krok = cas.Ted.AddSeconds(15);
                cas.Ted = krok < kdy ? krok : kdy;
                foreach (var u in kdo) await Veleni.OzviSeAsync(R.ZavodId, u, default);
            }
        }

        /// <summary>Úkon procedury, jak ho dělá endpoint: znamení, kdo velí, úkon.</summary>
        public async Task<string?> KlepneAsync(
            Guid kdo, DruhProcedury druh, DateTimeOffset? stisk = null, DateTimeOffset? novy = null)
        {
            await Veleni.OzviSeAsync(R.ZavodId, kdo, default);
            var velitel = await Veleni.KdoVeliProAsync(R.ZavodId, kdo, default);
            return await Zapis.ProceduraAsync(R, druh, stisk ?? cas.Ted, default, kdo, velitel, novy);
        }

        public async Task<string?> OhlasiAsync(Guid kdo, DateTimeOffset startV, DateTimeOffset stisk)
        {
            await Veleni.OzviSeAsync(R.ZavodId, kdo, default);
            var velitel = await Veleni.KdoVeliProAsync(R.ZavodId, kdo, default);
            return await Zapis.StartAsync(R, startV, default, kdo, velitel, stisk);
        }

        public async Task<string> VeliAsync() => (await Veleni.PohledAsync(R.ZavodId, null, default)).Jmeno!;
    }

    private async Task<Pole> PoleAsync()
    {
        var sp = fixture.Services.CreateAsyncScope().ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"veleni-{znacka}", Nazev = "Velení", Rok = 2027 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Regata velení",
            Datum = new DateOnly(2027, 5, 15), Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();
        var r = new Rozjizdka { ZavodId = zavod.Id, Cislo = 3, Stav = StavRozjizdky.Planovana };
        db.Rozjizdky.Add(r);
        Guid Clovek(string jmeno)
        {
            var u = new Uzivatel { Id = Guid.CreateVersion7(), Zobrazovane = jmeno };
            db.Uzivatele.Add(u);
            return u.Id;
        }
        var (milos, jana, honza) = (Clovek("Miloš"), Clovek("Jana"), Clovek("Honza"));
        await db.SaveChangesAsync();
        db.Opravneni.AddRange(
            new Opravneni { UzivatelId = milos, Role = Role.Rozhodci, SerieId = serie.Id, UdelenoV = T.AddDays(-1) },
            new Opravneni { UzivatelId = jana, Role = Role.Organizator, SerieId = serie.Id, ZavodId = zavod.Id, UdelenoV = T.AddDays(-30) });
        db.Pomocnici.Add(new Pomocnik { ZavodId = zavod.Id, UzivatelId = honza, OdV = T.AddHours(-4), ZaskrtlId = milos });
        await db.SaveChangesAsync();

        var pole = new Pole(db, new ZastavenyCas(T), sp.GetRequiredService<IUloziste>(), sp.GetRequiredService<Pobidka>())
        {
            R = r, Milos = milos, Jana = jana, Honza = honza,
        };
        foreach (var u in new[] { milos, jana, honza }) await pole.Veleni.OzviSeAsync(zavod.Id, u, default);
        return pole;
    }

    [Fact]
    public async Task Veli_nejvys_postaveny_a_zastupce_prevezme_az_po_minute()
    {
        var p = await PoleAsync();
        var pohled = await p.Veleni.PohledAsync(p.R.ZavodId, p.Jana, default);
        Assert.Equal(["Miloš", "Jana", "Honza"], pohled.Poradi.Select(c => c.Jmeno));
        Assert.Equal(p.Milos, pohled.UzivatelId);
        Assert.False(pohled.JsemTo);

        // Velitel jede: převzít nejde a Janin úkon neprojde.
        Assert.Contains("Miloš", await p.Veleni.PrevezmiAsync(p.R.ZavodId, p.Jana, default));
        Assert.Equal(Veleni.NeniVelitel, await p.KlepneAsync(p.Jana, DruhProcedury.Spustit));

        // Minutu se neozval. Samo se nestane nic, až klepnutím.
        await p.DoAsync(T.AddSeconds(70), p.Jana, p.Honza);
        Assert.Equal("Miloš", await p.VeliAsync());
        Assert.Null(await p.Veleni.PrevezmiAsync(p.R.ZavodId, p.Jana, default));
        Assert.Equal("Jana", await p.VeliAsync());
        Assert.Null(await p.KlepneAsync(p.Jana, DruhProcedury.Spustit));

        // Ozval se: velí zase sám, a doklad o tom zůstal.
        await p.DoAsync(T.AddSeconds(90), p.Milos, p.Jana);
        Assert.Equal("Miloš", await p.VeliAsync());
        Assert.Equal(Veleni.NeniVelitelPreruseni, await p.KlepneAsync(p.Jana, DruhProcedury.Odlozit));
        Assert.Equal(["Miloš", "Jana", "Miloš"],
            (await p.Veleni.PohledAsync(p.R.ZavodId, null, default)).Historie.Select(h => h.Kdo));
    }

    /// <summary>Převzetí stisknuté bez signálu dorazí pozdě: velitel se mezitím vrátil a velí dál.</summary>
    [Fact]
    public async Task Pozdni_prevzeti_vraceneho_velitele_neprebije()
    {
        var p = await PoleAsync();
        p.Cas.Ted = T.AddSeconds(90);
        await p.Veleni.OzviSeAsync(p.R.ZavodId, p.Milos, default);
        p.Cas.Ted = T.AddSeconds(100);
        await p.Veleni.OzviSeAsync(p.R.ZavodId, p.Jana, default);

        Assert.NotNull(await p.Veleni.PrevezmiAsync(p.R.ZavodId, p.Jana, default, TimeSpan.FromSeconds(25)));
        Assert.Equal("Miloš", await p.VeliAsync());
    }

    /// <summary>
    /// Scénář z makety: velitel bez signálu spustil, zástupce mezitím odložil.
    /// Po návratu platí velitelovo spuštění a karta ukáže obojí.
    /// </summary>
    [Fact]
    public async Task Velitelova_razitka_z_vypadku_prebiji_zastupce()
    {
        var p = await PoleAsync();
        await p.DoAsync(T.AddSeconds(65), p.Jana);
        Assert.Null(await p.Veleni.PrevezmiAsync(p.R.ZavodId, p.Jana, default));
        Assert.Null(await p.KlepneAsync(p.Jana, DruhProcedury.Spustit));
        // Janin start už padl: nad „jede" by pravidlo Milošovo spuštění odmítlo.
        p.Db.Trate.Add(new Trat { ZavodId = p.R.ZavodId, RozjizdkaId = p.R.Id, ZalozenaV = T, Stav = StavTrati.Prijato });
        await p.Db.SaveChangesAsync();
        var janinStart = p.R.StartV!.Value;
        await p.DoAsync(janinStart, p.Jana);
        Assert.Null(await p.OhlasiAsync(p.Jana, janinStart, janinStart));
        Assert.Equal(StavRozjizdky.Probiha, p.R.Stav);

        var stisk = T.AddSeconds(80);
        p.Cas.Ted = janinStart.AddSeconds(10);
        Assert.Null(await p.KlepneAsync(p.Milos, DruhProcedury.Spustit, stisk));
        await p.Db.Entry(p.R).ReloadAsync();
        Assert.Equal(stisk.AddMinutes(5), p.R.StartV);
        Assert.Equal(StavRozjizdky.Planovana, p.R.Stav);

        var mezitim = (await p.Veleni.PohledAsync(p.R.ZavodId, p.Milos, default)).Mezitim;
        Assert.Equal("Jana", mezitim!.Kdo);
        Assert.Equal(["spuštění 3. rozjížďky", "start 3. rozjížďky 13:46:05"], mezitim.Ukony.Select(u => u.Veta));
        Assert.All(mezitim.Ukony, u => Assert.True(u.Prebito));
        Assert.Equal("spuštění 3. rozjížďky", Assert.Single(mezitim.Moje).Veta);

        // Zástupce tu kartu nemá a po „Rozumím" zmizí i veliteli.
        Assert.Null((await p.Veleni.PohledAsync(p.R.ZavodId, p.Jana, default)).Mezitim);
        await p.Veleni.PrectenoAsync(p.R.ZavodId, p.Milos, default);
        Assert.Null((await p.Veleni.PohledAsync(p.R.ZavodId, p.Milos, default)).Mezitim);
    }

    /// <summary>
    /// Velitel spustil ještě se signálem, pak vypadl a jeho telefon jel dál.
    /// Zástupcův odklad se do běžící procedury nevloží.
    /// </summary>
    [Fact]
    public async Task Do_bezici_procedury_se_cas_zastupce_nevlozi()
    {
        var p = await PoleAsync();
        Assert.Null(await p.KlepneAsync(p.Milos, DruhProcedury.Spustit));
        var start = p.R.StartV!.Value;

        await p.DoAsync(T.AddSeconds(70), p.Jana);
        Assert.Null(await p.Veleni.PrevezmiAsync(p.R.ZavodId, p.Jana, default));
        Assert.Null(await p.KlepneAsync(p.Jana, DruhProcedury.Odlozit, novy: T.AddMinutes(30)));

        // Cizí čas v hlášení nevrátí nic, ten velitelův ano.
        p.Cas.Ted = T.AddSeconds(150);
        await p.Veleni.OzviSeAsync(p.R.ZavodId, p.Milos, default);
        await p.Veleni.VratBeziciAsync(p.R.ZavodId, p.Milos, new(3, start.AddMinutes(1)), default);
        await p.Db.Entry(p.R).ReloadAsync();
        Assert.Equal(T.AddMinutes(30), p.R.StartV);
        await p.Veleni.VratBeziciAsync(p.R.ZavodId, p.Milos, new(3, start), default);
        await p.Db.Entry(p.R).ReloadAsync();
        Assert.Equal(start, p.R.StartV);

        var mezitim = (await p.Veleni.PohledAsync(p.R.ZavodId, p.Milos, default)).Mezitim;
        Assert.Equal(("odklad 3. rozjížďky na 14:10", true),
            (Assert.Single(mezitim!.Ukony).Veta, mezitim.Ukony[0].Prebito));
    }

    /// <summary>Úkon klepnutý až po návratu jede nad tím, co zástupce udělal, a nic nepřebíjí.</summary>
    [Fact]
    public async Task Ukon_po_navratu_zastupce_neprebije()
    {
        var p = await PoleAsync();
        await p.DoAsync(T.AddSeconds(65), p.Jana);
        Assert.Null(await p.Veleni.PrevezmiAsync(p.R.ZavodId, p.Jana, default));
        Assert.Null(await p.KlepneAsync(p.Jana, DruhProcedury.Spustit));

        p.Cas.Ted = T.AddSeconds(90);
        await p.Veleni.OzviSeAsync(p.R.ZavodId, p.Milos, default);
        p.Cas.Ted = T.AddSeconds(95);
        // Janin odpočet běží, druhé spuštění pravidlo odmítne jako dřív.
        Assert.Contains("už běží", await p.KlepneAsync(p.Milos, DruhProcedury.Spustit));
        Assert.Null(await p.KlepneAsync(p.Milos, DruhProcedury.Odlozit));
        Assert.False(await p.Db.RazitkaStartu.AnyAsync(r => r.RozjizdkaId == p.R.Id && r.PrebitoV != null));
    }

    /// <summary>Znamení přes HTTP: kdo u vody nic nesmí, do pořadí se nedostane.</summary>
    [Fact]
    public async Task Znameni_pres_http_jen_tomu_kdo_smi_k_vode()
    {
        var json = new JsonSerializerOptions(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };
        var znacka = Guid.NewGuid().ToString("N")[..8];
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var serie = new Serie { Slug = $"znameni-{znacka}", Nazev = "Znamení", Rok = 2027 };
            db.Serie.Add(serie);
            await db.SaveChangesAsync();
            db.Zavody.Add(new Zavod
            {
                SerieId = serie.Id, Slug = "regata", Nazev = "Regata",
                Datum = OrlickyPohar.Api.Features.Spolecne.Praha.Den(DateTimeOffset.UtcNow), Stav = StavZavodu.Vypsany,
            });
            await db.SaveChangesAsync();
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, $"r-{znacka}", "Miloš", $"r-{znacka}@priklad.cz", TimeProvider.System, default);
            await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                serie.Id, null, $"r-{znacka}@priklad.cz", Role.Rozhodci, default);
        }

        var cesta = $"/sprava/serie/znameni-{znacka}/vysledky/regata/veleni/znameni";
        Assert.Equal(HttpStatusCode.Forbidden,
            (await fixture.KlientJako($"cizi-{znacka}").PostAsJsonAsync(cesta, new { })).StatusCode);

        var klient = fixture.KlientJako($"r-{znacka}");
        // Dvě znamení naráz založí jeden řádek.
        var odpovedi = await Task.WhenAll(klient.PostAsJsonAsync(cesta, new { }), klient.PostAsJsonAsync(cesta, new { }));
        Assert.All(odpovedi, o => Assert.Equal(HttpStatusCode.OK, o.StatusCode));
        var veleni = await odpovedi[0].Content.ReadFromJsonAsync<VeleniDto>(json);
        Assert.True(veleni!.JsemTo);
        Assert.Equal(VrstvaVeleni.Rozhodci, Assert.Single(veleni.Poradi).Vrstva);
    }
}
