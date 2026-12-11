using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Bodovani;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;
using VysledekVstup = OrlickyPohar.Api.Features.Import.VysledekVstup;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Přihláška půjčovní lodi na regatu a seriál</b> (konzilium půjčovní
/// lodi, ZAVER body 6 a 7). Půjčovní loď se vybírá ze seznamu, přihlásí ji
/// kdokoli s účtem, kormidelník je povinný a majitel (půjčovna) se za něj
/// nedosadí. Přihlašující k lodi nic trvalého nedostane. V seriálu nese loď
/// kormidelníka po zastávkách, v Lodích ročníku seznam „jeli“.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PujcovniPrihlaskaTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    /// <summary>
    /// Ročník s půjčovní Vlnou (majitel Půjčovna bez příjmení) a soukromou
    /// Bórou. Dvě odjeté regaty, na každé Vlnu kormidloval někdo jiný,
    /// a třetí vypsaná, na kterou se přihlašuje.
    /// </summary>
    private async Task<(string Slug, int Vlna, int Bora)> RocnikAsync()
    {
        var slug = $"pujc-{Guid.NewGuid():N}"[..20];
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug, Nazev: $"Pohár {slug}", Rok: 2026,
            Kategorie: [new("Race", 1)],
            Osoby:
            [
                new("pujcovna", "Yacht Point", $"Orlík{slug}"),
                new("svoboda", "Petr", $"Svoboda{slug}"),
                new("novak", "Jana", $"Nováková{slug}"),
                new("dvorak", "Eva", $"Dvořáková{slug}"),
            ],
            Lode:
            [
                new("vlna", $"Vlna {slug}", "CZE 7", "Fireball", "pujcovna"),
                new("bora", $"Bóra {slug}", "CZE 8", "Fireball", "dvorak"),
            ],
            Prihlasky: [new("vlna", "Race"), new("bora", "Race")],
            Zavody:
            [
                new("prvni", "Pohár Slunce", new DateOnly(2026, 4, 25), 1,
                    [new("vlna", "svoboda", null), new("bora", "dvorak", null)],
                    [new(1, null, StavRozjizdky.Dokoncena,
                        [new VysledekVstup("vlna", PoradiVCili: 1), new VysledekVstup("bora", PoradiVCili: 2)])]),
                new("druha", "Izolepa", new DateOnly(2026, 5, 23), 2,
                    [new("vlna", "novak", null), new("bora", "dvorak", null)],
                    [new(1, null, StavRozjizdky.Dokoncena,
                        [new VysledekVstup("bora", PoradiVCili: 1), new VysledekVstup("vlna", PoradiVCili: 2)])]),
                new("treti", "Podzimní", new DateOnly(2026, 9, 19), 3, [], [], Stav: StavZavodu.Vypsany),
            ]), Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var vlna = await db.Lode.SingleAsync(l => l.Nazev == $"Vlna {slug}");
        vlna.Pujcovni = true;
        // Půjčovna je vedená jedním polem: název firmy, prázdné příjmení.
        await db.Osoby.Where(o => o.Id == vlna.MajitelId)
            .ExecuteUpdateAsync(s => s.SetProperty(o => o.Jmeno, $"Yacht Point Orlík {slug}").SetProperty(o => o.Prijmeni, ""));
        // Je-li v databázi novější ročník, je tenhle uzavřený a import jméno
        // majitele zamrazil do přihlášky (`HistorieLodi`); test čte živé.
        await db.Prihlasky.Where(p => p.LodId == vlna.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.MajitelJmeno, (string?)null));
        await db.SaveChangesAsync();
        var bora = await db.Lode.Where(l => l.Nazev == $"Bóra {slug}").Select(l => l.Id).SingleAsync();
        return (slug, vlna.Id, bora);
    }

    /// <summary>Účet bez vazby k jakékoli lodi a bez osoby v evidenci.</summary>
    private async Task<(HttpClient Klient, Guid Id)> UcetAsync()
    {
        var subjekt = $"najem-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, "Karel Cizí", $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return (klient, await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync());
    }

    private static async Task<string?> ChybaAsync(HttpResponseMessage odpoved) =>
        (await odpoved.Content.ReadFromJsonAsync<JsonElement>(Json)).GetProperty("error").GetString();

    [Fact]
    public async Task Pujcovni_lod_se_vybira_ze_seznamu_a_prihlasi_ji_kdokoli()
    {
        var (slug, vlna, bora) = await RocnikAsync();
        var (klient, _) = await UcetAsync();

        // Ve výběru je jen loď se značkou, soukromá Bóra ne.
        var nabidka = await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(
            $"/ja/serie/{slug}/zavody/treti/prihlaska/pujcovni", Json);
        var jedina = Assert.Single(nabidka!);
        Assert.Equal((vlna, (string?)null), (jedina.LodId, jedina.ProcNe));

        // Soukromou loď cizí účet dál nepřihlásí.
        var cizi = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/treti/prihlaska",
            new PrihlaskaKapitanaVstup(bora, Souhlas: true, Kormidelnik: "Karel Cizí"), Json);
        Assert.Equal(PrihlaskaKapitana.BezPrava, await ChybaAsync(cizi));

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/treti/prihlaska",
            new PrihlaskaKapitanaVstup(vlna, "Jana a Petr", Souhlas: true, Kormidelnik: "Karel Cizí", PocetOsob: 3), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        // Po přihlášení výběr říká, že loď na regatu čeká.
        nabidka = await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(
            $"/ja/serie/{slug}/zavody/treti/prihlaska/pujcovni", Json);
        Assert.Equal(PrihlaskaKapitana.Ceka, Assert.Single(nabidka!).ProcNe);
    }

    /// <summary>
    /// <b>Kormidelník povinný, majitel se nedosadí</b> (bod 6): bez pole by
    /// ve výsledcích jela půjčovna — dřív `?? lod.Majitel`.
    /// </summary>
    [Fact]
    public async Task Bez_kormidelnika_neprojde_a_pujcovna_se_za_nej_nedosadi()
    {
        var (slug, vlna, _) = await RocnikAsync();
        var (klient, ja) = await UcetAsync();

        var bez = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/treti/prihlaska",
            new PrihlaskaKapitanaVstup(vlna, Souhlas: true), Json);
        Assert.Equal(PrihlaskaKapitana.KormidelnikPujcovni, await ChybaAsync(bez));
        var prazdny = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/treti/prihlaska",
            new PrihlaskaKapitanaVstup(vlna, Souhlas: true, Kormidelnik: "   "), Json);
        Assert.Equal(PrihlaskaKapitana.KormidelnikPujcovni, await ChybaAsync(prazdny));

        var prijmeni = $"Kormidelnik{Guid.NewGuid():N}"[..16];
        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/treti/prihlaska",
            new PrihlaskaKapitanaVstup(vlna, Souhlas: true, Kormidelnik: $"Ota {prijmeni}"), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var ucast = await db.Ucasti.Include(u => u.Kormidelnik).Include(u => u.Prihlaska).ThenInclude(p => p!.Lod)
            .SingleAsync(u => u.Zavod!.Slug == "treti" && u.Zavod.Serie!.Slug == slug);
        Assert.Equal(StavUcasti.Pozadavek, ucast.Stav);
        Assert.Equal(prijmeni, ucast.Kormidelnik!.Prijmeni);
        Assert.NotEqual(ucast.Prihlaska!.Lod!.MajitelId, ucast.KormidelnikId);
        Assert.Null(ucast.Kormidelnik.UserId);
        // Kontakt je přihlašující z účtu, ne půjčovna.
        Assert.EndsWith("@example.test", ucast.KontaktEmail);

        // <b>Přihlašující nic trvalého nedostane</b> (bod 1): žádná vazba
        // k lodi, majitel zůstává půjčovna, loď zůstává půjčovní.
        Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == vlna));
        Assert.False(await db.VazbyKLodim.AnyAsync(v => v.UzivatelId == ja));
        var lod = await db.Lode.Include(l => l.Majitel).SingleAsync(l => l.Id == vlna);
        Assert.True(lod.Pujcovni);
        Assert.StartsWith("Yacht Point Orlík", lod.Majitel!.Jmeno);
        Assert.Null(lod.Majitel.UserId);
    }

    /// <summary>
    /// Kormidluje-li přihlašující sám, je kormidelníkem jeho osoba z účtu —
    /// pořád bez vazby k lodi.
    /// </summary>
    [Fact]
    public async Task Kormidluje_li_prihlasujici_sam_je_to_jeho_osoba_bez_vazby()
    {
        var (slug, vlna, _) = await RocnikAsync();
        var (klient, ja) = await UcetAsync();
        int osobaId;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var osoba = db.Osoby.Add(new Features.Lode.Osoba { Jmeno = "Karel", Prijmeni = $"Cizí{slug}", UserId = ja }).Entity;
            await db.SaveChangesAsync();
            osobaId = osoba.Id;
        }

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/zavody/treti/prihlaska",
            new PrihlaskaKapitanaVstup(vlna, Souhlas: true, Kormidelnik: $"Karel Cizí{slug}"), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var ucast = await db.Ucasti.SingleAsync(u => u.Zavod!.Slug == "treti" && u.Zavod.Serie!.Slug == slug);
            Assert.Equal(osobaId, ucast.KormidelnikId);
            Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == vlna));
        }
    }

    /// <summary>
    /// <b>Seriál a Lodě ročníku</b> (bod 7): půjčovní loď nese značku, název
    /// půjčovny bez visící mezery a kormidelníka po zastávkách; soukromá
    /// loď kormidelníky nevydává.
    /// </summary>
    [Fact]
    public async Task Serial_vydava_u_pujcovni_lodi_kormidelniky_po_zastavkach()
    {
        var (slug, _, _) = await RocnikAsync();
        var anonym = fixture.CreateClient();

        var poradi = await anonym.GetFromJsonAsync<PoradiSerieDto>($"/serie/{slug}/poradi", Json);
        var lode = Assert.Single(poradi!.Kategorie).Lode;
        var vlna = lode.Single(l => l.Lod.StartsWith("Vlna"));
        Assert.True(vlna.Pujcovni);
        Assert.Equal($"Yacht Point Orlík {slug}", vlna.Majitel);
        Assert.Equal(poradi.Zastavky.Count, vlna.Kormidelnici!.Count);
        Assert.Equal([$"Petr Svoboda{slug}", $"Jana Nováková{slug}"], vlna.Kormidelnici);
        var bora = lode.Single(l => l.Lod.StartsWith("Bóra"));
        Assert.False(bora.Pujcovni);
        Assert.Null(bora.Kormidelnici);

        var rocnik = await anonym.GetFromJsonAsync<JsonElement>($"/serie/{slug}", Json);
        var prihlasky = rocnik.GetProperty("prihlasky").EnumerateArray().ToList();
        var jeli = prihlasky.Single(p => p.GetProperty("lod").GetString()!.StartsWith("Vlna"))
            .GetProperty("jeli").Deserialize<List<KormidelnikNaRegateDto>>(Json)!;
        Assert.Equal(
            [new("prvni", "Pohár Slunce", $"Petr Svoboda{slug}"), new("druha", "Izolepa", $"Jana Nováková{slug}")],
            jeli);
        var boraJeli = prihlasky.Single(p => p.GetProperty("lod").GetString()!.StartsWith("Bóra"));
        Assert.True(!boraJeli.TryGetProperty("jeli", out var j) || j.ValueKind == JsonValueKind.Null);
    }
}
