using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Bodovani;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;
using UznaniVysledku = OrlickyPohar.Api.Migrations.UznaniVysledku;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Uznání výsledků za celou regatu</b> proti reálnému PostgreSQL
/// (konzilium 4. 12. 2026): uznání a jeho transakce, práva, otisk, zkrácení
/// lhůty v témž požadavku, zmrazení, vzetí zpět a pohár ze snímku, zámek
/// koncem dne, deaktivace lodi, souběh a migrace.
/// <para>
/// Databázi sdílí celá kolekce a nic se neuklízí — každý test má vlastní
/// ročník. Jede se na skutečném čase: regata byla před třemi dny, takže
/// skončila a lhůta dávno uplynula, pokud test neřekne jinak.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class UznaniSpravaTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private sealed record Regata(
        string Serie, string Slug, int SerieId, int ZavodId, int Alfa, int Beta,
        string Rozhodci, string Poradatel, string CiziRozhodci);

    /// <summary>
    /// Ročník s jednou regatou o dvou dojetých rozjížďkách. Alfa vyhrála obě.
    /// K tomu tři účty: rozhodčí ročníku, pořadatel regaty a rozhodčí jiného
    /// ročníku.
    /// </summary>
    private async Task<Regata> RegataAsync(
        DateTimeOffset? dojezd = null, DateOnly? datum = null, bool poradatelUznava = false,
        StavRozjizdky druha = StavRozjizdky.Dokoncena)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();

        var serie = new Serie { Slug = $"uzn-{znacka}", Nazev = "Uznání", Rok = 2027, Publikovano = true };
        var cizi = new Serie { Slug = $"uzn-cizi-{znacka}", Nazev = "Cizí", Rok = 2027 };
        db.Serie.AddRange(serie, cizi);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        db.Kategorie.Add(kategorie);
        var alfa = new Lod { Nazev = $"Alfa {znacka}", MajitelId = osoba.Id };
        var beta = new Lod { Nazev = $"Beta {znacka}", MajitelId = osoba.Id };
        db.Lode.AddRange(alfa, beta);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = "jarni", Nazev = "Jarní vítr",
            Datum = datum ?? Praha.Den(DateTimeOffset.UtcNow).AddDays(-3),
            Stav = StavZavodu.Vypsany, Publikovano = true, PoradatelUznava = poradatelUznava,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var pa = new Prihlaska { SerieId = serie.Id, LodId = alfa.Id, KategorieId = kategorie.Id };
        var pb = new Prihlaska { SerieId = serie.Id, LodId = beta.Id, KategorieId = kategorie.Id };
        db.Prihlasky.AddRange(pa, pb);
        await db.SaveChangesAsync();
        var ua = new Ucast { ZavodId = zavod.Id, PrihlaskaId = pa.Id };
        var ub = new Ucast { ZavodId = zavod.Id, PrihlaskaId = pb.Id };
        db.Ucasti.AddRange(ua, ub);
        await db.SaveChangesAsync();

        var kdy = dojezd ?? DateTimeOffset.UtcNow.AddDays(-3);
        foreach (var cislo in new[] { 1, 2 })
        {
            var stav = cislo == 2 ? druha : StavRozjizdky.Dokoncena;
            var r = new Rozjizdka
            {
                ZavodId = zavod.Id, Cislo = cislo, Stav = stav, Revize = 1,
                StartV = stav == StavRozjizdky.Planovana ? null : kdy.AddHours(-1),
            };
            db.Rozjizdky.Add(r);
            await db.SaveChangesAsync();
            if (stav != StavRozjizdky.Dokoncena) continue;
            db.Vysledky.AddRange(
                new Vysledek { RozjizdkaId = r.Id, UcastId = ua.Id, PoradiVCili = 1, DojezdV = kdy.AddMinutes(-5) },
                new Vysledek { RozjizdkaId = r.Id, UcastId = ub.Id, PoradiVCili = 2, DojezdV = kdy });
            await db.SaveChangesAsync();
        }

        async Task<string> UcetAsync(string jmeno, int serieId, int? zavodId, Role role)
        {
            var subjekt = $"{jmeno}-{znacka}";
            var email = $"{subjekt}@priklad.cz";
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            await sp.GetRequiredService<OpravneniSprava>().UdelAsync(serieId, zavodId, email, role, default);
            return subjekt;
        }

        return new Regata(
            serie.Slug, zavod.Slug, serie.Id, zavod.Id, pa.Id, pb.Id,
            await UcetAsync("rozhodci", serie.Id, null, Role.Rozhodci),
            await UcetAsync("poradatel", serie.Id, zavod.Id, Role.Organizator),
            await UcetAsync("cizi", cizi.Id, null, Role.Rozhodci));
    }

    private HttpClient Klient(string subjekt) => fixture.KlientJako(subjekt, email: $"{subjekt}@priklad.cz");

    private string Cesta(Regata r, string kam = "") => $"/sprava/serie/{r.Serie}/vysledky/{r.Slug}{kam}";

    private async Task<UznaniRegatyDto> BlokAsync(Regata r, string? kdo = null) =>
        (await Klient(kdo ?? r.Rozhodci).GetFromJsonAsync<UznaniRegatyDto>(Cesta(r, "/uznani"), Json))!;

    private async Task<HttpResponseMessage> UznejAsync(Regata r, string? kdo = null, string? duvod = null,
        IReadOnlyList<RevizeRozjizdkyDto>? otisk = null)
    {
        otisk ??= (await BlokAsync(r)).Otisk;
        return await Klient(kdo ?? r.Rozhodci).PostAsJsonAsync(
            Cesta(r, "/uznani"), new UznaniVstup(otisk, duvod), Json);
    }

    private async Task<T> VeSluzbeAsync<T>(Func<IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider);
    }

    private Task<Zavod> ZavodAsync(Regata r) =>
        VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Zavody.AsNoTracking().SingleAsync(z => z.Id == r.ZavodId));

    private Task<List<Rozjizdka>> RozjizdkyAsync(Regata r) =>
        VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Rozjizdky.AsNoTracking()
            .Where(x => x.ZavodId == r.ZavodId).OrderBy(x => x.Cislo).ToListAsync());

    private Task<int> PushuAsync(Regata r, string text) =>
        VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Odeslani
            .CountAsync(o => o.Odber == $"serie:{r.Serie}" && o.Text == text));

    private async Task<PoradiSerieDto> PoradiAsync(Regata r) =>
        (await fixture.CreateClient().GetFromJsonAsync<PoradiSerieDto>($"/serie/{r.Serie}/poradi", Json))!;

    private async Task<ZavodDetailDto> DetailAsync(Regata r) =>
        (await fixture.CreateClient().GetFromJsonAsync<ZavodDetailDto>($"/serie/{r.Serie}/zavody/{r.Slug}", Json))!;

    /// <summary>Zapíše druhé rozjížďce obrácené pořadí: vyhraje Beta.</summary>
    private Task<string?> ObratDruhouAsync(Regata r) =>
        VeSluzbeAsync(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var druha = await db.Rozjizdky.SingleAsync(x => x.ZavodId == r.ZavodId && x.Cislo == 2);
            return (await sp.GetRequiredService<ZapisSprava>().UlozAsync(
                druha, [new(r.Alfa, PoradiVCili: 2), new(r.Beta, PoradiVCili: 1)], default,
                revize: druha.Revize)).Chyba;
        });

    // ---- uznání ---------------------------------------------------------------

    [Fact]
    public async Task Uznani_zamkne_pusti_ven_ulozi_snimek_historii_a_zaradi_jeden_push()
    {
        var r = await RegataAsync();

        var blok = await BlokAsync(r);
        Assert.True(blok.SmiUznat);
        Assert.True(blok.JdeUznat);
        Assert.Empty(await PoradiZastavkyAsync(r));

        var odpoved = await UznejAsync(r);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
        var po = (await odpoved.Content.ReadFromJsonAsync<UznaniRegatyDto>(Json))!;
        Assert.True(po.Uznano);
        Assert.Equal($"Účet {r.Rozhodci}", po.Uznal);
        var zaznam = Assert.Single(po.Historie);
        Assert.Equal(UdalostUznani.Uznano, zaznam.Udalost);
        // Prohlášení o protestech je doklad, co rozhodčí uznáním tvrdil (H5).
        Assert.Equal(Uznani.Prohlaseni, zaznam.Duvod);

        var zavod = await ZavodAsync(r);
        Assert.NotNull(zavod.VysledkyUznanoV);
        Assert.NotNull(zavod.UznalId);
        Assert.Equal(StavZavodu.Odjety, zavod.Stav);
        var snimek = Uznani.Nacti(zavod.SnimekUznani)!;
        Assert.Equal([1, 2], snimek.Rozjizdky.Select(x => x.Cislo));
        Assert.All(await RozjizdkyAsync(r), x =>
        {
            Assert.Equal(StavVysledku.Schvaleno, x.StavVysledku);
            Assert.True(x.Publikovano);
        });

        // Jeden push za regatu, žádný po rozjížďkách.
        Assert.Equal(1, await PushuAsync(r, Uznani.PushPrvni));
        Assert.Equal(0, await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Odeslani
            .CountAsync(o => o.Odber == $"serie:{r.Serie}" && o.Text.Contains("rozjížďky jsou venku"))));

        // Pohár ji teď počítá a veřejná stránka to řekne.
        Assert.Equal(["jarni"], await PoradiZastavkyAsync(r));
        var detail = await DetailAsync(r);
        Assert.True(detail.Uznani!.Uznano);

        // Druhé uznání nic nepošle a neprojde.
        Assert.Equal(HttpStatusCode.Conflict, (await UznejAsync(r)).StatusCode);
        Assert.Equal(1, await PushuAsync(r, Uznani.PushPrvni));
    }

    private async Task<List<string>> PoradiZastavkyAsync(Regata r) =>
        [.. (await PoradiAsync(r)).Zastavky.Select(z => z.Slug)];

    [Theory]
    [InlineData("poradatel", false, HttpStatusCode.Forbidden)]
    [InlineData("poradatel", true, HttpStatusCode.OK)]
    [InlineData("cizi", false, HttpStatusCode.Forbidden)]
    public async Task Uznava_rozhodci_rocniku_a_poradatel_jen_s_prepinacem(
        string kdo, bool prepinac, HttpStatusCode cekam)
    {
        var r = await RegataAsync(poradatelUznava: prepinac);
        var ucet = kdo == "poradatel" ? r.Poradatel : r.CiziRozhodci;

        Assert.Equal(cekam, (await UznejAsync(r, ucet)).StatusCode);

        // Vzít zpět platí totéž síto.
        var zpet = await Klient(ucet).PostAsJsonAsync(Cesta(r, "/uznani/zpet"), new VzetiUznaniVstup("Omyl."), Json);
        Assert.Equal(cekam == HttpStatusCode.OK ? HttpStatusCode.OK : HttpStatusCode.Forbidden, zpet.StatusCode);
    }

    [Fact]
    public async Task Otisk_ktery_nesedi_vrati_409_s_vetou_ktera_rozjizdka()
    {
        var r = await RegataAsync();
        var otisk = (await BlokAsync(r)).Otisk;

        // Mezitím někdo sáhl na sadu druhé rozjížďky.
        await VeSluzbeAsync(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            (await db.Rozjizdky.SingleAsync(x => x.ZavodId == r.ZavodId && x.Cislo == 2)).Revize++;
            return await db.SaveChangesAsync();
        });

        var odpoved = await UznejAsync(r, otisk: otisk);
        Assert.Equal(HttpStatusCode.Conflict, odpoved.StatusCode);
        var telo = await odpoved.Content.ReadFromJsonAsync<JsonElement>();
        Assert.StartsWith("2. rozjížďka se mezitím změnila", telo.GetProperty("error").GetString());
        Assert.Null((await ZavodAsync(r)).VysledkyUznanoV);
    }

    [Fact]
    public async Task Nesplnene_podminky_vrati_400_se_seznamem()
    {
        var r = await RegataAsync(druha: StavRozjizdky.Probiha);

        var blok = await BlokAsync(r);
        Assert.False(blok.JdeUznat);
        var jede = blok.Podminky.Single(p => p.Kod == "jede" && !p.Splnena);
        Assert.Equal(2, jede.Rozjizdka);

        var odpoved = await UznejAsync(r);
        Assert.Equal(HttpStatusCode.BadRequest, odpoved.StatusCode);
        var telo = await odpoved.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains(telo.GetProperty("podminky").EnumerateArray(),
            p => p.GetProperty("rozjizdka").GetInt32() == 2);
    }

    [Fact]
    public async Task Uznani_a_zkraceni_lhuty_jdou_jednim_pozadavkem()
    {
        // Poslední loď dojela před půlhodinou, regata byla včera — lhůta běží.
        var r = await RegataAsync(dojezd: DateTimeOffset.UtcNow.AddMinutes(-30));

        var blok = await BlokAsync(r);
        Assert.False(blok.JdeUznat);
        Assert.True(blok.JdeUznatSeZkracenim);
        Assert.StartsWith("Všechny lodě se vzdaly protestu", blok.PredvyplnenyDuvod);

        Assert.Equal(HttpStatusCode.BadRequest, (await UznejAsync(r)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await UznejAsync(r, duvod: blok.PredvyplnenyDuvod)).StatusCode);

        var zavod = await ZavodAsync(r);
        Assert.NotNull(zavod.LhutaRegatyZkracenaDo);
        Assert.Equal(blok.PredvyplnenyDuvod, zavod.LhutaRegatyDuvod);
        Assert.NotNull(zavod.LhutaRegatyZaklad);
        Assert.NotNull(zavod.LhutaRegatyFixovanaDo);
        var po = await BlokAsync(r);
        Assert.True(po.Lhuta.Uplynula);
        Assert.Equal(blok.PredvyplnenyDuvod, po.Lhuta.DuvodZkraceni);
    }

    // ---- zmrazení a vzetí zpět ---------------------------------------------------

    [Fact]
    public async Task Uznana_regata_odmitne_zapis_revizi_ohlaseni_i_pohar()
    {
        var r = await RegataAsync();
        Assert.Equal(HttpStatusCode.OK, (await UznejAsync(r)).StatusCode);
        var klient = Klient(r.Rozhodci);

        async Task Odmitne(HttpResponseMessage odpoved)
        {
            Assert.Equal(HttpStatusCode.BadRequest, odpoved.StatusCode);
            Assert.Equal(Uznani.RegataJeUznana,
                (await odpoved.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("error").GetString());
        }

        await Odmitne(await klient.PostAsJsonAsync(Cesta(r, "/rozjizdky/1/stav"),
            new { stav = "KRevizi", duvod = "Protest." }));
        await Odmitne(await klient.PostAsJsonAsync(Cesta(r, "/rozjizdky"), new { doSerie = true }));
        await Odmitne(await klient.PostAsJsonAsync(Cesta(r, "/rozjizdky/1/pohar"), new { doSerie = false }));
        await Odmitne(await klient.PutAsJsonAsync(Cesta(r, "/rozjizdky/1/vysledky"),
            new { revize = 1, radky = new[] { new { prihlaskaId = r.Alfa, poradiVCili = 1 } } }));

        // Deaktivace lodi projde a zapíše řádek do historie uznání.
        var (lod, chyba) = await VeSluzbeAsync(async sp =>
        {
            var ja = await sp.GetRequiredService<AppDbContext>().Uzivatele
                .Where(u => u.Zobrazovane == $"Účet {r.Rozhodci}").Select(u => u.Id).SingleAsync();
            return await sp.GetRequiredService<PrihlaskyRocnikuSprava>().PrepniAsync(
                r.SerieId, r.Beta, new ZmenaPrihlaskyVstup(StavPrihlasky.Deaktivovana, "Prodaná loď."),
                PrihlaskyRocniku.Kdo.Rozhodci, ja, default);
        });
        Assert.Null(chyba);
        Assert.NotNull(lod);
        var blok = await BlokAsync(r);
        Assert.Contains(blok.Historie, h => h.Udalost == UdalostUznani.DeaktivaceLodi);
        // A pohár ji vyndá živě, snímek se nemění.
        Assert.DoesNotContain((await PoradiAsync(r)).Kategorie.Single().Lode, l => l.Lod.StartsWith("Beta"));
    }

    [Fact]
    public async Task Vzate_zpet_drzi_v_poharu_snimek_a_znovu_uznane_posle_jiny_push()
    {
        var r = await RegataAsync();
        Assert.Equal(HttpStatusCode.OK, (await UznejAsync(r)).StatusCode);
        var pred = await PoradiAsync(r);

        var bez = await Klient(r.Rozhodci).PostAsJsonAsync(Cesta(r, "/uznani/zpet"), new VzetiUznaniVstup(" "), Json);
        Assert.Equal(HttpStatusCode.BadRequest, bez.StatusCode);
        var zpet = await Klient(r.Rozhodci).PostAsJsonAsync(
            Cesta(r, "/uznani/zpet"), new VzetiUznaniVstup("Pozdní protest Bety."), Json);
        Assert.Equal(HttpStatusCode.OK, zpet.StatusCode);

        var zavod = await ZavodAsync(r);
        Assert.Null(zavod.VysledkyUznanoV);
        Assert.NotNull(zavod.SnimekUznani);
        Assert.All(await RozjizdkyAsync(r), x => Assert.Equal(StavVysledku.Schvaleno, x.StavVysledku));

        // Oprava: revize (smí rozhodčí), nový zápis, návrat do návrhu.
        var klient = Klient(r.Rozhodci);
        Assert.Equal(HttpStatusCode.OK, (await klient.PostAsJsonAsync(Cesta(r, "/rozjizdky/2/stav"),
            new { stav = "KRevizi", duvod = "Rozhodnutí protestu: Alfa DSQ." })).StatusCode);
        Assert.Null(await ObratDruhouAsync(r));

        // Pohár i veřejná stránka drží naposled uznanou podobu.
        Assert.Equivalent(pred.Kategorie, (await PoradiAsync(r)).Kategorie);
        var detail = await DetailAsync(r);
        Assert.False(detail.Uznani!.Uznano);
        Assert.True(detail.Uznani.ZeSnimku);
        Assert.Equal([2], detail.Uznani.Opravuje);
        Assert.Equal("Pozdní protest Bety.", detail.Uznani.DuvodVzetiZpet);
        Assert.Equal(1, detail.Rozjizdky.Single(x => x.Cislo == 2).Vysledky
            .Single(v => v.Lod.StartsWith("Alfa")).PoradiVCili);

        // Uznání zamkne i rozjížďku v revizi a pošle „znovu uznané".
        var blok = await BlokAsync(r);
        Assert.True(blok.JdeUznat, string.Join(" ", blok.Podminky.Where(p => !p.Splnena).Select(p => p.Veta)));
        Assert.Equal([2], blok.Opravuje);
        Assert.Equal(HttpStatusCode.OK, (await UznejAsync(r)).StatusCode);
        Assert.Equal(StavVysledku.Schvaleno, (await RozjizdkyAsync(r))[1].StavVysledku);
        Assert.Equal(1, await PushuAsync(r, Uznani.PushZnovu));

        // Teď pohár počítá opravu: Alfa ve druhé rozjížďce druhá, body jinak.
        var alfaPred = pred.Kategorie.Single().Lode.Single(l => l.Lod.StartsWith("Alfa"));
        var alfaPo = (await PoradiAsync(r)).Kategorie.Single().Lode.Single(l => l.Lod.StartsWith("Alfa"));
        Assert.Equal(0, alfaPred.Body);
        Assert.NotEqual(alfaPred.Body, alfaPo.Body);
        Assert.Equal(1, detail.Rozjizdky.Count(x => x.Cislo == 2));
        Assert.Equal(2, (await DetailAsync(r)).Rozjizdky.Single(x => x.Cislo == 2).Vysledky
            .Single(v => v.Lod.StartsWith("Alfa")).PoradiVCili);
    }

    // ---- souběh ---------------------------------------------------------------

    [Fact]
    public async Task Uznani_a_vraceni_k_revizi_naraz_skonci_jednim_z_nich_celym()
    {
        for (var pokus = 0; pokus < 4; pokus++)
        {
            var r = await RegataAsync();
            var otisk = (await BlokAsync(r)).Otisk;

            var uznaniUkol = UznejAsync(r, otisk: otisk);
            var revizeUkol = Klient(r.Rozhodci).PostAsJsonAsync(Cesta(r, "/rozjizdky/1/stav"),
                new { stav = "KRevizi", duvod = "Protest." });
            await Task.WhenAll(uznaniUkol, revizeUkol);
            var uznani = await uznaniUkol;
            var revize = await revizeUkol;

            var zavod = await ZavodAsync(r);
            var prvni = (await RozjizdkyAsync(r))[0];

            // Buď prošlo uznání a vrácení odmítlo zmrazení, nebo prošlo
            // vrácení a uznání drží revize bez uloženého zápisu. Nikdy obojí.
            if (zavod.VysledkyUznanoV is not null)
            {
                Assert.Equal(HttpStatusCode.OK, uznani.StatusCode);
                Assert.Equal(HttpStatusCode.BadRequest, revize.StatusCode);
                Assert.Equal(StavVysledku.Schvaleno, prvni.StavVysledku);
            }
            else
            {
                Assert.Equal(HttpStatusCode.OK, revize.StatusCode);
                Assert.NotEqual(HttpStatusCode.OK, uznani.StatusCode);
                Assert.Equal(StavVysledku.KRevizi, prvni.StavVysledku);
            }
        }
    }

    // ---- zámek koncem dne -------------------------------------------------------

    [Theory]
    [InlineData(true, StavVysledku.Schvaleno)]
    [InlineData(false, StavVysledku.Navrzeno)]
    public async Task Konec_dne_od_rozhodciho_zamkne_dojete_rozjizdky(bool rozhodci, StavVysledku cekam)
    {
        // Dnes, poslední loď před deseti minutami — lhůta běží, zámek na ni nečeká.
        var r = await RegataAsync(dojezd: DateTimeOffset.UtcNow.AddMinutes(-10), datum: Praha.Den(DateTimeOffset.UtcNow),
            druha: StavRozjizdky.Planovana);

        var (konec, chyba) = await VeSluzbeAsync(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var kdo = await db.Uzivatele.Select(u => u.Id).FirstAsync();
            return await sp.GetRequiredService<KonecDneSprava>().UkonciAsync(
                r.ZavodId, kdo, new KonecDneVstup(DuvodKonceDne.NedostatekVetru), default, rozhodci);
        });

        Assert.Null(chyba);
        var rozjizdky = await RozjizdkyAsync(r);
        Assert.Equal(cekam, rozjizdky[0].StavVysledku);
        // Neodjetá se nezamyká (konec regaty ji vyřadí jako nejetou).
        Assert.NotEqual(StavVysledku.Schvaleno, rozjizdky[1].StavVysledku);
        Assert.Equal(rozhodci ? new[] { 1 } : Array.Empty<int>(), konec!.Zamcene);

        if (!rozhodci) return;

        // Vrácení konce dne zámek nevrací.
        await VeSluzbeAsync(async sp =>
        {
            var kdo = await sp.GetRequiredService<AppDbContext>().Uzivatele.Select(u => u.Id).FirstAsync();
            return await sp.GetRequiredService<KonecDneSprava>().VratAsync(r.ZavodId, kdo, default);
        });
        Assert.Equal(StavVysledku.Schvaleno, (await RozjizdkyAsync(r))[0].StavVysledku);
    }

    // ---- předběžné ---------------------------------------------------------------

    [Fact]
    public async Task Dojeta_rozjizdka_je_venku_jako_predbezna_bez_pushe()
    {
        var r = await RegataAsync();

        var detail = await DetailAsync(r);
        Assert.Null(detail.Uznani);
        Assert.Equal(2, detail.Rozjizdky.Single(x => x.Cislo == 1).Vysledky.Count);
        // Předběžná čísla do poháru nejdou.
        Assert.Empty(await PoradiZastavkyAsync(r));

        // Zápis z cílovky vyvěšení poznamená.
        Assert.Null(await ObratDruhouAsync(r));
        var druha = (await RozjizdkyAsync(r))[1];
        Assert.NotNull(druha.PredbezneVyvesenoV);
        Assert.Equal(druha.Revize, druha.RevizePriVyveseni);
        Assert.Equal(0, await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Odeslani
            .CountAsync(o => o.Odber == $"serie:{r.Serie}")));

        // <b>Oprava se veřejně ukáže hned</b>, bez publikace (Z2): druhou
        // rozjížďku teď vede Beta.
        var poOprave = await DetailAsync(r);
        Assert.StartsWith("Beta", poOprave.Rozjizdky.Single(x => x.Cislo == 2).Vysledky[0].Lod);
    }

    /// <summary>
    /// <b>Ruční publikace s pushem není</b> (revize průchodů, Z2): endpoint
    /// zmizel a karta ji nesmí nabídnout ani staršímu klientovi.
    /// </summary>
    [Fact]
    public async Task Publikace_rozjizdky_neexistuje_a_neni_k_nabidce()
    {
        var r = await RegataAsync();
        var klient = Klient(r.Rozhodci);

        var odpoved = await klient.PostAsJsonAsync(Cesta(r, "/rozjizdky/1/publikace"), new { publikovano = true });
        Assert.Contains(odpoved.StatusCode, new[] { HttpStatusCode.NotFound, HttpStatusCode.MethodNotAllowed });

        var prehled = await klient.GetFromJsonAsync<PrehledVysledkuDto>(Cesta(r), Json);
        Assert.All(prehled!.Rozjizdky, x => Assert.False(x.SmiPublikovat));
        Assert.Equal(0, await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Odeslani
            .CountAsync(o => o.Odber == $"serie:{r.Serie}")));
    }

    // ---- věta pro veřejnost (Z4) ----------------------------------------------------

    private async Task<HttpResponseMessage> PoznamkaAsync(Regata r, string? poznamka, string? kdo = null) =>
        await Klient(kdo ?? r.Rozhodci).PostAsJsonAsync(
            Cesta(r, "/uznani/poznamka"), new PoznamkaUznaniVstup(poznamka), Json);

    [Fact]
    public async Task Veta_pro_verejnost_jde_zapsat_zmenit_smazat_a_s_uznanim_zmizi()
    {
        var r = await RegataAsync();

        // Zapsat: oříznutá, v bloku i veřejně.
        var zapis = await PoznamkaAsync(r, "  Uznání čekám do neděle, kontroluji papírový zápis.  ");
        Assert.Equal(HttpStatusCode.OK, zapis.StatusCode);
        Assert.Equal("Uznání čekám do neděle, kontroluji papírový zápis.",
            (await zapis.Content.ReadFromJsonAsync<UznaniRegatyDto>(Json))!.Poznamka);
        Assert.Equal("Uznání čekám do neděle, kontroluji papírový zápis.", (await DetailAsync(r)).PoznamkaUznani);

        // Změnit.
        Assert.Equal(HttpStatusCode.OK, (await PoznamkaAsync(r, "Uznám v pondělí.")).StatusCode);
        Assert.Equal("Uznám v pondělí.", (await BlokAsync(r)).Poznamka);
        Assert.Equal("Uznám v pondělí.", (await DetailAsync(r)).PoznamkaUznani);

        // Smazat prázdnou.
        Assert.Equal(HttpStatusCode.OK, (await PoznamkaAsync(r, "  ")).StatusCode);
        Assert.Null((await BlokAsync(r)).Poznamka);
        Assert.Null((await DetailAsync(r)).PoznamkaUznani);

        // Dlouhá neprojde, pořadatel bez přepínače nesmí.
        Assert.Equal(HttpStatusCode.BadRequest,
            (await PoznamkaAsync(r, new string('a', Uznani.PoznamkaNejvic + 1))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await PoznamkaAsync(r, "Zítra.", r.Poradatel)).StatusCode);

        // Žádná zpráva s ní neodešla.
        Assert.Equal(0, await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Odeslani
            .CountAsync(o => o.Odber == $"serie:{r.Serie}")));

        // S uznáním sama zmizí — i z dat, takže se po vzetí zpět nevrátí.
        Assert.Equal(HttpStatusCode.OK, (await PoznamkaAsync(r, "Uznám v pondělí.")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await UznejAsync(r)).StatusCode);
        Assert.Null((await ZavodAsync(r)).PoznamkaUznani);
        Assert.Null((await DetailAsync(r)).PoznamkaUznani);
        Assert.Null((await BlokAsync(r)).Poznamka);

        // Nad uznanou regatou se zapsat nedá.
        Assert.Equal(HttpStatusCode.BadRequest, (await PoznamkaAsync(r, "Ještě něco.")).StatusCode);

        // Jediná zpráva je ta z uznání.
        Assert.Equal(1, await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Odeslani
            .CountAsync(o => o.Odber == $"serie:{r.Serie}")));
    }

    // ---- import a migrace ---------------------------------------------------------

    private static Features.Import.SerieVstup Soubor(string slug, int poradiBety = 2) => new(
        Slug: slug,
        Nazev: $"Pohár {slug}",
        Rok: 2026,
        Kategorie: [new("Race", 1)],
        Osoby: [new("novak", "Jan", "Novák")],
        Lode: [new("a", $"Alfa {slug}", null, null, "novak"), new("b", $"Beta {slug}", null, null, "novak"),
            new("c", $"Cé {slug}", null, null, "novak")],
        Prihlasky: [new("a", "Race"), new("b", "Race"), new("c", "Race")],
        Zavody:
        [
            new(
                Slug: "dlouha",
                Nazev: "Čtyřiadvacítka",
                Datum: new DateOnly(2026, 6, 13),
                Poradi: 1,
                Ucasti: [new("a", null, null), new("b", null, null), new("c", null, null)],
                Rozjizdky:
                [
                    // Čas přes den: interval v JSON by vyšel jako „1 day …".
                    new(1, new DateTimeOffset(2026, 6, 13, 10, 0, 0, TimeSpan.FromHours(2)), StavRozjizdky.Dokoncena,
                    [
                        new("a", PoradiVCili: 1, CasSekundy: 93_600,
                            DojezdV: new DateTimeOffset(2026, 6, 14, 12, 0, 0, TimeSpan.FromHours(2))),
                        new("b", PoradiVCili: poradiBety),
                        new("c", Kod: KodVysledku.Dnf),
                    ]),
                    new(2, null, StavRozjizdky.Dokoncena, [new("b", PoradiVCili: 1), new("a", PoradiVCili: 2)]),
                ]),
        ]);

    private async Task<HttpResponseMessage> ImportujAsync(Features.Import.SerieVstup vstup, string dotaz = "")
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        return await klient.PostAsJsonAsync($"/import/serie{dotaz}", vstup, Json);
    }

    [Fact]
    public async Task Import_uzna_novou_regatu_a_uznanou_neprepise_bez_opravy()
    {
        const string slug = "uzn-import";
        Assert.Equal(HttpStatusCode.OK, (await ImportujAsync(Soubor(slug))).StatusCode);

        var zavod = await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Zavody.AsNoTracking()
            .SingleAsync(z => z.Serie!.Slug == slug));
        Assert.NotNull(zavod.VysledkyUznanoV);
        var historie = await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().HistorieUznani
            .Where(h => h.ZavodId == zavod.Id).Select(h => h.Udalost).ToListAsync());
        Assert.Equal([UdalostUznani.Import], historie);

        // Týž soubor znovu: nic se nemění, žádná kolize.
        Assert.Equal(HttpStatusCode.OK, (await ImportujAsync(Soubor(slug))).StatusCode);

        // Jiná čísla nad uznanou regatou: bezpečný režim je odmítne.
        var opraveny = Soubor(slug, poradiBety: 3);
        var odpoved = await ImportujAsync(opraveny);
        Assert.Equal(HttpStatusCode.Conflict, odpoved.StatusCode);
        Assert.Contains("uznanou", await odpoved.Content.ReadAsStringAsync());

        // Oprava s otiskem projde, přepíše snímek a zapíše to do historie.
        var nahled = await (await ImportujAsync(opraveny, "?rezim=nahled")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains(nahled.GetProperty("kolize").EnumerateArray(),
            k => k.GetProperty("co").GetString()!.Contains("uznanou"));
        var otisk = nahled.GetProperty("otisk").GetString();
        Assert.Equal(HttpStatusCode.OK, (await ImportujAsync(opraveny, $"?rezim=oprava&otisk={otisk}")).StatusCode);

        var po = await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().Zavody.AsNoTracking()
            .SingleAsync(z => z.Id == zavod.Id));
        Assert.NotNull(po.VysledkyUznanoV);
        Assert.Equal(3, Uznani.Nacti(po.SnimekUznani)!.Rozjizdky[0].Vysledky.Max(v => v.PoradiVCili));
        Assert.Equal(2, await VeSluzbeAsync(sp => sp.GetRequiredService<AppDbContext>().HistorieUznani
            .CountAsync(h => h.ZavodId == zavod.Id && h.Udalost == UdalostUznani.Import)));
    }

    [Fact]
    public async Task Snimek_z_migrace_dava_stejne_poradi_jako_snimek_z_aplikace()
    {
        // ZAVER, bod 8: seriál se přepne na snímky až po zeleném testu, že
        // pořadí vychází před migrací i po ní stejně. Snímek z importu je
        // ten aplikační; migrace ho spočítá v SQL ze stejných řádků.
        const string slug = "uzn-migrace";
        Assert.Equal(HttpStatusCode.OK, (await ImportujAsync(Soubor(slug))).StatusCode);
        var serie = new Regata(slug, "dlouha", 0, 0, 0, 0, "", "", "");
        var pred = await PoradiAsync(serie);

        var (aplikace, migrace) = await VeSluzbeAsync(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var zavod = await db.Zavody.SingleAsync(z => z.Serie!.Slug == slug);
            var zAplikace = Uznani.Nacti(zavod.SnimekUznani);

            zavod.SnimekUznani = null;
            zavod.VysledkyUznanoV = null;
            await db.SaveChangesAsync();
            // Bez parametrů, ale EF i tak čte složené závorky jako místa pro
            // parametry — pole `'{}'` v SQL se musí zdvojit.
            await db.Database.ExecuteSqlRawAsync(
                UznaniVysledku.ZaplnSnimky(zavod.Id).Replace("{", "{{").Replace("}", "}}"));

            await db.Entry(zavod).ReloadAsync();
            Assert.NotNull(zavod.VysledkyUznanoV);
            return (zAplikace, Uznani.Nacti(zavod.SnimekUznani));
        });

        Assert.True(Uznani.StejneVysledky(aplikace, migrace));
        Assert.Equal(93_600, migrace!.Rozjizdky[0].Vysledky.Single(v => v.PoradiVCili == 1).CasSekundy);
        // Čísla, ne hlavička: v ní je od 4. 12. 2026 i čas uznání, a ten
        // migrace píše svůj.
        var po = await PoradiAsync(serie);
        Assert.Equivalent(pred.Kategorie, po.Kategorie);
        Assert.Equal(pred.Zastavky.Select(z => z.Slug), po.Zastavky.Select(z => z.Slug));
    }
}
