using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Appka;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Požadavky na API 8a–8c</b> z konzilia nad rozcestníkem appky
/// (9. 12. 2026, <c>docs/konzilium/rozcestnik-appky/ZAVER.md</c>) proti
/// reálnému PostgreSQL. Ochrany v appce obejde druhý telefon, zastaralá
/// obrazovka i fronta po výpadku sítě — proto je musí držet server.
/// <para>
/// Jede na skutečném čase: „den regaty" je pražské dnes. Každý test má
/// vlastní ročník, databázi sdílí celá kolekce.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class StartovniProceduraSpravaTests(PostgresFixture fixture)
{
    private static DateOnly Dnes => Praha.Den(DateTimeOffset.UtcNow);

    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private static async Task<(Zavod Zavod, Rozjizdka Rozjizdka)> RegataAsync(
        AppDbContext db, DateOnly datum, DateOnly? datumKonce = null)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"procedura-{znacka}", Nazev = "Procedura", Rok = datum.Year };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var zavod = new Zavod
        {
            SerieId = serie.Id,
            Slug = $"regata-{znacka}",
            Nazev = "Regata procedury",
            Datum = datum,
            DatumKonce = datumKonce,
            Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var r = new Rozjizdka { ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Planovana };
        db.Rozjizdky.Add(r);
        await db.SaveChangesAsync();
        return (zavod, r);
    }

    private static async Task<Guid> UzivatelAsync(AppDbContext db, string jmeno)
    {
        var u = new Uzivatel { Id = Guid.CreateVersion7(), Zobrazovane = jmeno };
        db.Uzivatele.Add(u);
        await db.SaveChangesAsync();
        return u.Id;
    }

    // ---- 8a ----------------------------------------------------------------

    [Fact]
    public async Task Druhe_spusteni_behem_odpoctu_start_neposune()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (_, r) = await RegataAsync(db, Dnes);

        var ted = DateTimeOffset.UtcNow;
        Assert.Null(await zapis.ProceduraAsync(r, DruhProcedury.Spustit, ted, default));
        // Čas z databáze, ne z paměti: Postgres drží mikrosekundy, .NET na
        // Linuxu sto nanosekund — a CI by pak hlásilo posun, který není.
        await db.Entry(r).ReloadAsync();
        var start = r.StartV;
        Assert.NotNull(start);

        // Druhý telefon zmáčkne o dvě minuty později.
        var chyba = await zapis.ProceduraAsync(r, DruhProcedury.Spustit, ted.AddMinutes(2), default);

        Assert.NotNull(chyba);
        Assert.Contains("už běží", chyba);
        await db.Entry(r).ReloadAsync();
        Assert.Equal(start, r.StartV);
    }

    // ---- 8b ----------------------------------------------------------------

    [Fact]
    public async Task Mimo_den_regaty_se_procedura_nespusti()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (_, vcera) = await RegataAsync(db, Dnes.AddDays(-3), Dnes.AddDays(-2));
        var (_, zitra) = await RegataAsync(db, Dnes.AddDays(1));

        Assert.Equal(ZapisSprava.MimoDenRegaty,
            await zapis.ProceduraAsync(vcera, DruhProcedury.Spustit, DateTimeOffset.UtcNow, default));
        Assert.Equal(ZapisSprava.MimoDenRegaty,
            await zapis.ProceduraAsync(zitra, DruhProcedury.Spustit, DateTimeOffset.UtcNow, default));
        Assert.Null(vcera.StartV);
    }

    /// <summary>Vícedenní regata: druhý den je den regaty taky.</summary>
    [Fact]
    public async Task Druhy_den_vicedenni_regaty_se_spousti()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var (_, r) = await RegataAsync(db, Dnes.AddDays(-1), Dnes);

        Assert.Null(await sp.GetRequiredService<ZapisSprava>()
            .ProceduraAsync(r, DruhProcedury.Spustit, DateTimeOffset.UtcNow, default));
    }

    [Fact]
    public async Task Z_vody_se_mimo_den_regaty_rozjizdka_neohlasi()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (zavod, _) = await RegataAsync(db, Dnes.AddDays(-3));
        var (dnesni, _) = await RegataAsync(db, Dnes);

        var (zVody, chyba) = await zapis.PridejRozjizdkuAsync(zavod.Id, default, zVody: true);
        Assert.Null(zVody);
        Assert.Equal(ZapisSprava.MimoDenRegaty, chyba);

        // Web přepisuje papír i po regatě — jemu se okno nevnucuje.
        var (zWebu, _) = await zapis.PridejRozjizdkuAsync(zavod.Id, default);
        Assert.NotNull(zWebu);

        Assert.NotNull((await zapis.PridejRozjizdkuAsync(dnesni.Id, default, zVody: true)).Rozjizdka);
    }

    /// <summary>
    /// Přes HTTP: appku pozná server podle hlavičky verze, kterou nese
    /// každý její požadavek. Web ji nemá.
    /// </summary>
    [Fact]
    public async Task Appka_po_regate_neohlasi_web_ano()
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var subjekt = $"ohlaseni-{znacka}";
        var email = $"{subjekt}@priklad.cz";
        string serie, slug;

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var (zavod, _) = await RegataAsync(db, Dnes.AddDays(-3));
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            await sp.GetRequiredService<OpravneniSprava>()
                .UdelAsync(zavod.SerieId, null, email, Role.Rozhodci, default);
            serie = await db.Serie.Where(x => x.Id == zavod.SerieId).Select(x => x.Slug).SingleAsync();
            slug = zavod.Slug;
        }

        var cesta = $"/sprava/serie/{serie}/vysledky/{slug}/rozjizdky";

        var appka = fixture.KlientJako(subjekt, email: email);
        appka.DefaultRequestHeaders.Add(VerzeAppky.Hlavicka, "platforma=ios;otisk=x;aktualizace=y");
        var zAppky = await appka.PostAsJsonAsync(cesta, new { doSerie = true });
        Assert.Equal(HttpStatusCode.BadRequest, zAppky.StatusCode);

        var web = fixture.KlientJako(subjekt, email: email);
        var zWebu = await web.PostAsJsonAsync(cesta, new { doSerie = true });
        Assert.Equal(HttpStatusCode.Created, zWebu.StatusCode);
    }

    /// <summary>
    /// <b>Orientační čas startu</b> (Filip, 10. 12. 2026): web ho řekne při
    /// přípravě rozjížďky a rozhodčí ho zpřesní. Je to jen informace —
    /// po startu se změnit nedá a veřejně zmizí, platí skutečný start.
    /// Posun schválně jiný než nula: do databáze jde UTC.
    /// </summary>
    [Fact]
    public async Task Orientacni_cas_se_rekne_predem_a_po_startu_mizi()
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var subjekt = $"orientace-{znacka}";
        var email = $"{subjekt}@priklad.cz";
        string serie, slug;
        int zavodId;

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var (zavod, _) = await RegataAsync(db, Dnes);
            zavod.Publikovano = true;
            var s = await db.Serie.SingleAsync(x => x.Id == zavod.SerieId);
            s.Publikovano = true;
            await db.SaveChangesAsync();
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            await sp.GetRequiredService<OpravneniSprava>()
                .UdelAsync(zavod.SerieId, null, email, Role.Rozhodci, default);
            serie = s.Slug;
            slug = zavod.Slug;
            zavodId = zavod.Id;
        }

        var web = fixture.KlientJako(subjekt, email: email);
        var cesta = $"/sprava/serie/{serie}/vysledky/{slug}/rozjizdky";
        var kolem = new DateTimeOffset(2026, 12, 10, 14, 0, 0, TimeSpan.FromHours(1));

        var zalozena = await web.PostAsJsonAsync(cesta, new { doSerie = true, orientacniStartV = kolem });
        Assert.Equal(HttpStatusCode.Created, zalozena.StatusCode);
        var radek = await zalozena.Content.ReadFromJsonAsync<RozjizdkaSpravaRadek>(Json);
        Assert.Equal(kolem, radek!.OrientacniStartV);
        Assert.Equal(StavRozjizdky.Planovana, radek.Stav);
        Assert.Null(radek.StartV);

        var presneji = kolem.AddMinutes(20);
        var zmena = await web.PutAsJsonAsync($"{cesta}/{radek.Cislo}/orientacni-start",
            new { orientacniStartV = presneji });
        Assert.Equal(HttpStatusCode.OK, zmena.StatusCode);
        Assert.Equal(presneji, (await zmena.Content.ReadFromJsonAsync<RozjizdkaSpravaRadek>(Json))!.OrientacniStartV);

        var verejne = await fixture.CreateClient().GetFromJsonAsync<ZavodDetailDto>($"/serie/{serie}/zavody/{slug}", Json);
        Assert.Equal(presneji, verejne!.Rozjizdky.Single(r => r.Cislo == radek.Cislo).OrientacniStartV);

        // Start řídí appka: po něm orientační čas neplatí.
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var db = sp.GetRequiredService<AppDbContext>();
            var r = await db.Rozjizdky.SingleAsync(x => x.ZavodId == zavodId && x.Cislo == radek.Cislo);
            Assert.Null(await sp.GetRequiredService<ZapisSprava>()
                .ProceduraAsync(r, DruhProcedury.Spustit, DateTimeOffset.UtcNow, default));
        }

        var poStartu = await web.PutAsJsonAsync($"{cesta}/{radek.Cislo}/orientacni-start",
            new { orientacniStartV = (DateTimeOffset?)null });
        Assert.Equal(HttpStatusCode.BadRequest, poStartu.StatusCode);

        var poStartuVerejne = await fixture.CreateClient().GetFromJsonAsync<ZavodDetailDto>($"/serie/{serie}/zavody/{slug}", Json);
        Assert.Null(poStartuVerejne!.Rozjizdky.Single(r => r.Cislo == radek.Cislo).OrientacniStartV);
    }

    // ---- 8c ----------------------------------------------------------------

    [Fact]
    public async Task Odlozit_a_odvolat_smi_jen_velitel_a_po_prevzeti_zastup()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var veleni = sp.GetRequiredService<VeleniSprava>();
        var (zavod, r) = await RegataAsync(db, Dnes);
        var hlavni = await UzivatelAsync(db, "Hlavní");
        var kolega = await UzivatelAsync(db, "Kolega");

        Assert.Null(await veleni.PrevezmiAsync(zavod.Id, hlavni, default));

        // Spustit smí jen ten, kdo velí — appka na to spoléhá.
        Assert.Equal(Veleni.NeniVelitel, await zapis.ProceduraAsync(
            r, DruhProcedury.Spustit, DateTimeOffset.UtcNow, default, kolega, hlavni));
        Assert.Null(r.StartV);

        Assert.Null(await zapis.ProceduraAsync(
            r, DruhProcedury.Spustit, DateTimeOffset.UtcNow, default, hlavni, hlavni));
        await db.Entry(r).ReloadAsync();
        var start = r.StartV;

        // Kolega bez velení neodloží.
        var cizi = await zapis.ProceduraAsync(
            r, DruhProcedury.Odlozit, DateTimeOffset.UtcNow, default, kolega, hlavni);
        Assert.Equal(Veleni.NeniVelitelPreruseni, cizi);
        await db.Entry(r).ReloadAsync();
        Assert.Equal(start, r.StartV);

        // Hlavní onemocní: kolega velení převezme a odložit už smí.
        Assert.Null(await veleni.PrevezmiAsync(zavod.Id, kolega, default));
        var velitel = await veleni.KdoVeliAsync(zavod.Id, default);
        Assert.Null(await zapis.ProceduraAsync(
            r, DruhProcedury.Odlozit, DateTimeOffset.UtcNow, default, kolega, velitel));
        Assert.Null(r.StartV);
    }

    [Fact]
    public async Task Odvolat_bezici_rozjizdku_cizi_starter_nesmi()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (zavod, r) = await RegataAsync(db, Dnes);
        var hlavni = await UzivatelAsync(db, "Hlavní");
        var kolega = await UzivatelAsync(db, "Kolega");
        r.Stav = StavRozjizdky.Probiha;
        r.StartV = DateTimeOffset.UtcNow.AddMinutes(-2);
        await db.SaveChangesAsync();

        Assert.Equal(Veleni.NeniVelitelPreruseni, await zapis.ProceduraAsync(
            r, DruhProcedury.Odvolat, DateTimeOffset.UtcNow, default, kolega, hlavni));
        Assert.Null(await zapis.ProceduraAsync(
            r, DruhProcedury.Odvolat, DateTimeOffset.UtcNow, default, hlavni, hlavni));
        Assert.NotNull(r.OpakovacOd);

        // Svěšení opakovače dává nový čas startu — patří k odvolání.
        Assert.Equal(Veleni.NeniVelitelPreruseni, await zapis.ProceduraAsync(
            r, DruhProcedury.OpakovacDolu, DateTimeOffset.UtcNow, default, kolega, hlavni));
    }

    /// <summary>
    /// Svěšení opakovače nad jedoucí rozjížďkou znamená, že odvolání
    /// na server nedošlo (starší appka držela jediný čekající úkon) —
    /// opakovaný start se musí započítat i tak (ZPJ 36). Dřív se stav
    /// četl až po přepnutí na plánovanou a počítadlo zůstalo na nule.
    /// </summary>
    [Fact]
    public async Task Sveseni_nad_jedouci_rozjizdkou_dozene_opakovany_start()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (_, r) = await RegataAsync(db, Dnes);
        r.Stav = StavRozjizdky.Probiha;
        r.StartV = DateTimeOffset.UtcNow.AddMinutes(-2);
        await db.SaveChangesAsync();

        Assert.Null(await zapis.ProceduraAsync(
            r, DruhProcedury.OpakovacDolu, DateTimeOffset.UtcNow, default));

        Assert.Equal(1, r.OpakovanychStartu);
        Assert.Equal(StavRozjizdky.Planovana, r.Stav);
    }

    /// <summary>
    /// Odvolání a po něm svěšení je jeden opakovaný start, ne dva.
    /// </summary>
    [Fact]
    public async Task Odvolani_a_sveseni_je_jeden_opakovany_start()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (_, r) = await RegataAsync(db, Dnes);
        r.Stav = StavRozjizdky.Probiha;
        r.StartV = DateTimeOffset.UtcNow.AddMinutes(-2);
        await db.SaveChangesAsync();

        Assert.Null(await zapis.ProceduraAsync(
            r, DruhProcedury.Odvolat, DateTimeOffset.UtcNow, default));
        Assert.Null(await zapis.ProceduraAsync(
            r, DruhProcedury.OpakovacDolu, DateTimeOffset.UtcNow.AddSeconds(30), default));

        Assert.Equal(1, r.OpakovanychStartu);
    }

    /// <summary>
    /// Rozhodčí ročníku smí k vodě na každé zastávce, ale velení převezme
    /// jen ve dnech regaty — na loňské nebo březnové regatě start nejede.
    /// </summary>
    [Fact]
    public async Task Veleni_mimo_den_regaty_prevzit_nejde()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var veleni = sp.GetRequiredService<VeleniSprava>();
        var (minula, _) = await RegataAsync(db, Dnes.AddDays(-30));
        var (pristi, _) = await RegataAsync(db, Dnes.AddDays(7));
        var rozhodci = await UzivatelAsync(db, "Rozhodčí ročníku");

        Assert.Equal(Veleni.MimoDenRegaty, await veleni.PrevezmiAsync(minula.Id, rozhodci, default));
        Assert.Equal(Veleni.MimoDenRegaty, await veleni.PrevezmiAsync(pristi.Id, rozhodci, default));
        Assert.Null(await veleni.KdoVeliAsync(minula.Id, default));
    }

    // ---- ST5: odklad s novým časem jedním tělem ----------------------------

    /// <summary>
    /// Odklad a nový čas v témže požadavku (ST5, 14. 12. 2026). Dřív šly
    /// dvěma voláními a čas, který dorazil první, odklad smazal.
    /// </summary>
    [Fact]
    public async Task Odklad_s_novym_casem_cas_nesmaze()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var veleni = sp.GetRequiredService<VeleniSprava>();
        var (zavod, r) = await RegataAsync(db, Dnes);
        var hlavni = await UzivatelAsync(db, "Hlavní");
        Assert.Null(await veleni.PrevezmiAsync(zavod.Id, hlavni, default));

        var ted = DateTimeOffset.UtcNow;
        Assert.Null(await zapis.ProceduraAsync(r, DruhProcedury.Spustit, ted, default, hlavni, hlavni));

        // Mikrosekundy dolů: Postgres drží méně, než .NET pošle.
        var novy = new DateTimeOffset(ted.AddMinutes(30).Ticks / TimeSpan.TicksPerSecond * TimeSpan.TicksPerSecond, TimeSpan.Zero);
        Assert.Null(await zapis.ProceduraAsync(
            r, DruhProcedury.Odlozit, ted.AddMinutes(1), default, hlavni, hlavni, novy));

        await db.Entry(r).ReloadAsync();
        Assert.Equal(novy, r.StartV);
        Assert.Equal(StavRozjizdky.Planovana, r.Stav);
        // Ručně zapsaný čas od velitele je velitelský čas, jako v `StartAsync`.
        Assert.True(r.StartOdVelitele);
    }

    [Fact]
    public async Task Novy_cas_jde_jen_s_odkladem_a_jen_do_budoucna()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var zapis = sp.GetRequiredService<ZapisSprava>();
        var (_, r) = await RegataAsync(db, Dnes);
        var ted = DateTimeOffset.UtcNow;

        Assert.Equal(ZapisSprava.NovyCasJenSOdkladem, await zapis.ProceduraAsync(
            r, DruhProcedury.Spustit, ted, default, novyStart: ted.AddMinutes(20)));
        Assert.Null(r.StartV);

        Assert.Null(await zapis.ProceduraAsync(r, DruhProcedury.Spustit, ted, default));
        await db.Entry(r).ReloadAsync();
        var start = r.StartV;

        Assert.Equal(ZapisSprava.NovyCasPredOdkladem, await zapis.ProceduraAsync(
            r, DruhProcedury.Odlozit, ted.AddMinutes(1), default, novyStart: ted));
        await db.Entry(r).ReloadAsync();
        Assert.Equal(start, r.StartV);
    }
}
