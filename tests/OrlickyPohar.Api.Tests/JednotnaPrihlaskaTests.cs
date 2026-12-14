using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Jednotná přihláška</b> (PL1, API-2) a <b>posádka lodi s QR</b> (API-4)
/// proti reálnému PostgreSQL: nová loď se znakem a mezikrokem při shodě
/// jména, koupě potvrzená schválením (stará posádka a telefony se odpojí),
/// posádka přepínači a úprava podané přihlášky.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class JednotnaPrihlaskaTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private sealed record Pole(string Slug, int ZavodId, int Joy, Guid Rozhodci);

    /// <summary>Ročník s vypsanou regatou a lodí JOY v poháru (schválená, bez vazeb).</summary>
    private async Task<Pole> PoleAsync()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var z = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"pl1-{z}", Nazev = "PL1", Rok = 2027, Publikovano = true };
        db.Serie.Add(serie);
        var majitel = new Osoba { Jmeno = "Petr", Prijmeni = $"Novák {z}" };
        db.Osoby.Add(majitel);
        var rozhodci = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Rozhodčí {z}", ZalozenV = DateTimeOffset.UtcNow };
        db.Uzivatele.Add(rozhodci);
        await db.SaveChangesAsync();
        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        db.Kategorie.Add(kategorie);
        var joy = new Lod { Nazev = $"JOY {z}", CisloPlachty = "CZE 457", MajitelId = majitel.Id };
        db.Lode.Add(joy);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = "zkusebni", Nazev = "Zkušební", Datum = new DateOnly(2027, 6, 1),
            Stav = StavZavodu.Vypsany, Publikovano = true,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();
        db.Prihlasky.Add(new Prihlaska
        {
            SerieId = serie.Id, LodId = joy.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena,
        });
        await db.SaveChangesAsync();
        return new Pole(serie.Slug, zavod.Id, joy.Id, rozhodci.Id);
    }

    private async Task<(HttpClient Klient, Guid Id)> UcetAsync(string jmeno)
    {
        var subjekt = $"pl1-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, jmeno, $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return (klient, await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync());
    }

    private async Task VazbaAsync(int lod, Guid ucet, RoleKLodi role)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.VazbyKLodim.Add(new VazbaKLodi { LodId = lod, UzivatelId = ucet, Role = role, VzniklaV = DateTimeOffset.UtcNow });
        await db.SaveChangesAsync();
    }

    private static string Adresa(Pole p) => $"/ja/serie/{p.Slug}/zavody/zkusebni/prihlaska";

    private static async Task<string?> ChybaAsync(HttpResponseMessage odpoved) =>
        (await odpoved.Content.ReadFromJsonAsync<JsonElement>(Json)).GetProperty("error").GetString();

    private async Task<(LodNaZastavceDto? Lod, string? Chyba)> SchvalAsync(Pole p, int lodId, bool rozhodci)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var prihlaska = await db.Prihlasky.Where(x => x.LodId == lodId && x.Serie!.Slug == p.Slug)
            .Select(x => x.Id).SingleAsync();
        return await scope.ServiceProvider.GetRequiredService<PrihlaskySprava>().PrepniAsync(
            p.ZavodId, prihlaska, StavUcasti.Prihlasena, default,
            role: rozhodci ? Prihlasky.Kdo.Rozhodci : Prihlasky.Kdo.Poradatel, kdo: p.Rozhodci);
    }

    [Fact]
    public async Task Nova_lod_chce_znak_a_pri_shode_jmena_se_zepta()
    {
        var p = await PoleAsync();
        var (klient, ja) = await UcetAsync("Jana Nováková");
        var nazevJoy = $"JOY {p.Slug[4..]}";

        // „Joy“ sedí s JOY v poháru: mezikrok 409 s nalezenou lodí.
        var shoda = await klient.PostAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(0, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, NovaLod: new NovaLodNaRegatuVstup(nazevJoy.ToLower()),
            Kategorie: "Race", PoznavaciZnak: "bílý trup"), Json);
        Assert.Equal(HttpStatusCode.Conflict, shoda.StatusCode);
        var dto = await shoda.Content.ReadFromJsonAsync<ShodaLodiDto>(Json);
        Assert.Equal((p.Joy, nazevJoy, "CZE 457", "Race"), (dto!.LodId, dto.Lod, dto.CisloPlachty, dto.Kategorie));

        // „Ne, jiná loď“ se stejným jménem nejde: body by se rozpadly.
        var stejna = await klient.PostAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(0, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, NovaLod: new NovaLodNaRegatuVstup(nazevJoy, JinaLod: true),
            Kategorie: "Race", PoznavaciZnak: "bílý trup"), Json);
        Assert.Equal(HttpStatusCode.BadRequest, stejna.StatusCode);

        // Bez znaku ne (PL1-7).
        var nazev = $"Vlnka {p.Slug}";
        var bezZnaku = await klient.PostAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(0, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, NovaLod: new NovaLodNaRegatuVstup(nazev), Kategorie: "Race"), Json);
        Assert.Equal(JednotnaPrihlaska.ZnakPovinny, await ChybaAsync(bezZnaku));

        var ok = await klient.PostAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(0, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, NovaLod: new NovaLodNaRegatuVstup(nazev, "CZE 9"),
            Kategorie: "Race", PoznavaciZnak: "zelený trup", PocetOsob: 3), Json);
        Assert.Equal(HttpStatusCode.Created, ok.StatusCode);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var lod = await db.Lode.Include(l => l.Majitel).SingleAsync(l => l.Nazev == nazev);
            Assert.Equal((ja, "zelený trup", "CZE 9"), (lod.Majitel!.UserId!.Value, lod.PoznavaciZnak!, lod.CisloPlachty!));
            Assert.True(await db.VazbyKLodim.AnyAsync(v => v.LodId == lod.Id && v.UzivatelId == ja && v.Role == RoleKLodi.Majitel));
            var rocnik = await db.Prihlasky.SingleAsync(x => x.LodId == lod.Id);
            Assert.Equal(StavPrihlasky.Ceka, rocnik.Stav);
            var ucast = await db.Ucasti.Include(u => u.Kormidelnik).SingleAsync(u => u.PrihlaskaId == rocnik.Id);
            Assert.Equal((StavUcasti.Pozadavek, DruhLodiNaRegatu.Vlastni, 3, ja),
                (ucast.Stav, ucast.Druh!.Value, ucast.PocetOsob!.Value, ucast.Kormidelnik!.UserId!.Value));
        }

        // Jedním schválením jede loď i pohár.
        var lodId = (await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(Adresa(p), Json))!.Single().LodId;
        var (radek, chyba) = await SchvalAsync(p, lodId, rozhodci: true);
        Assert.Null(chyba);
        Assert.Equal(StavUcasti.Prihlasena, radek!.Stav);
        await using (var scope = fixture.Services.CreateAsyncScope())
            Assert.Equal(StavPrihlasky.Schvalena, await scope.ServiceProvider.GetRequiredService<AppDbContext>()
                .Prihlasky.Where(x => x.LodId == lodId).Select(x => x.Stav).SingleAsync());
    }

    [Fact]
    public async Task Koupe_potvrdi_rozhodci_schvalenim_a_stara_posadka_odpadne()
    {
        var p = await PoleAsync();
        var (_, stary) = await UcetAsync("Petr Novák");
        var (_, clen) = await UcetAsync("Eva Malá");
        await VazbaAsync(p.Joy, stary, RoleKLodi.Kapitan);
        await VazbaAsync(p.Joy, clen, RoleKLodi.Posadka);
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Klice.Add(new KlicLodi { LodId = p.Joy, Otisk = Guid.NewGuid().ToString("N"), VydalUcetId = clen, VydanV = DateTimeOffset.UtcNow });
            await db.SaveChangesAsync();
        }
        var (klient, kupec) = await UcetAsync("Jana Nováková");

        // Loď vede jiný: bez důvodu 409 s tím, kdo ji vede.
        var bezDuvodu = await klient.PostAsJsonAsync(Adresa(p),
            new PrihlaskaKapitanaVstup(p.Joy, Souhlas: true, Druh: DruhLodiNaRegatu.Vlastni), Json);
        Assert.Equal(HttpStatusCode.Conflict, bezDuvodu.StatusCode);
        var shoda = await bezDuvodu.Content.ReadFromJsonAsync<ShodaLodiDto>(Json);
        Assert.True(shoda!.VedeJiny);
        Assert.Equal("Petr Novák", shoda.Kapitan);

        var koupe = await klient.PostAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(p.Joy, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, ZmenaKapitana: DuvodZmenyKapitana.Koupe), Json);
        Assert.Equal(HttpStatusCode.Created, koupe.StatusCode);

        // Kupec vidí svou přihlášku k úpravě, i když k lodi vazbu ještě nemá.
        var moje = Assert.Single((await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(Adresa(p), Json))!);
        Assert.True(moje.VedeJiny);
        Assert.Equal(DuvodZmenyKapitana.Koupe, moje.Podana!.ZmenaKapitana);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var prehled = await scope.ServiceProvider.GetRequiredService<PrihlaskySprava>()
                .PrehledAsync(p.ZavodId, poradatel: false, default, rozhodci: true);
            var profil = prehled.Lode.Single(l => l.LodId == p.Joy).Profil!;
            Assert.Equal(DuvodZmenyKapitana.Koupe, profil.ZmenaKapitana);
            Assert.True(profil.PrihlasujeJiny);
        }

        // Pořadatel koupi nepředá; rozhodčí ano.
        Assert.NotNull((await SchvalAsync(p, p.Joy, rozhodci: false)).Chyba);
        var (_, chyba) = await SchvalAsync(p, p.Joy, rozhodci: true);
        Assert.Null(chyba);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Equal(kupec, await db.Lode.Where(l => l.Id == p.Joy).Select(l => l.Majitel!.UserId).SingleAsync());
            var vazby = await db.VazbyKLodim.Where(v => v.LodId == p.Joy).Select(v => v.UzivatelId).ToListAsync();
            Assert.Equal([kupec], vazby);
            Assert.False(await db.Klice.AnyAsync(k => k.LodId == p.Joy && k.OdebranV == null));
        }
    }

    [Fact]
    public async Task Posadka_prepinaci_a_uprava_schvalene_jen_pri_zmene_lodi()
    {
        var p = await PoleAsync();
        var (klient, ja) = await UcetAsync("Jana Nováková");
        var (_, tomas) = await UcetAsync("Tomáš Novák");
        await VazbaAsync(p.Joy, ja, RoleKLodi.Majitel);
        await VazbaAsync(p.Joy, tomas, RoleKLodi.Posadka);
        int telefon;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var k = new KlicLodi { LodId = p.Joy, Otisk = Guid.NewGuid().ToString("N"), VydalUcetId = ja, Jmeno = "Eva", VydanV = DateTimeOffset.UtcNow };
            db.Klice.Add(k);
            await db.SaveChangesAsync();
            telefon = k.Id;
        }

        var posadka = await klient.GetFromJsonAsync<PosadkaLodiDto>($"/ja/lode/{p.Joy}/posadka?serie={p.Slug}&zavod=zkusebni", Json);
        Assert.True(posadka!.ParovatJde);
        Assert.True(posadka.Lide[0].Ja);
        Assert.True(posadka.Lide[0].Jede);
        var tom = posadka.Lide.Single(c => c.Klic == PosadkaLodi.Ucet(tomas));
        Assert.True(tom.SmimOdebrat);
        Assert.False(tom.Jede);
        Assert.Contains(posadka.Lide, c => c.Klic == $"k:{telefon}" && c.MaTelefon);

        // Cizí posádku nevidí.
        var (cizi, _) = await UcetAsync("Cizí Člověk");
        Assert.Equal(HttpStatusCode.Forbidden, (await cizi.GetAsync($"/ja/lode/{p.Joy}/posadka")).StatusCode);

        var podana = await klient.PostAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(p.Joy, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, Jedou: [PosadkaLodi.Ucet(tomas), $"k:{telefon}", "u:neznamy"]), Json);
        Assert.Equal(HttpStatusCode.Created, podana.StatusCode);
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var u = await db.Ucasti.Include(x => x.Clenove).SingleAsync(x => x.ZavodId == p.ZavodId);
            Assert.Equal(3, u.PocetOsob);
            Assert.Equal(["Eva", "Tomáš Novák"], u.Clenove.Select(c => c.Jmeno).Order());
        }
        posadka = await klient.GetFromJsonAsync<PosadkaLodiDto>($"/ja/lode/{p.Joy}/posadka?serie={p.Slug}&zavod=zkusebni", Json);
        Assert.True(posadka!.Lide.Single(c => c.Klic == PosadkaLodi.Ucet(tomas)).Jede);

        // Úprava čekající: Tomáš nejede.
        var uprava = await klient.PutAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(p.Joy, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, Jedou: [$"k:{telefon}"], PocetOsob: 4), Json);
        Assert.Equal(HttpStatusCode.OK, uprava.StatusCode);

        Assert.Null((await SchvalAsync(p, p.Joy, rozhodci: true)).Chyba);

        // Schválená: poznámka a posádka ji nevrátí…
        var poznamka = await klient.PutAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(p.Joy, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, Jedou: [], Poznamka: "Přijedeme v devět."), Json);
        Assert.Equal(StavUcasti.Prihlasena, (await poznamka.Content.ReadFromJsonAsync<PrijataPrihlaskaDto>(Json))!.Stav);
        // …změna lodi ano.
        var plachta = await klient.PutAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(p.Joy, Souhlas: true,
            Druh: DruhLodiNaRegatu.Vlastni, Jedou: [], CisloPlachty: "CZE 458"), Json);
        Assert.Equal(StavUcasti.Pozadavek, (await plachta.Content.ReadFromJsonAsync<PrijataPrihlaskaDto>(Json))!.Stav);

        // Dnešní appka bez `druh` posílá dál starý tvar: čekající se nepřepíše.
        var stara = await klient.PostAsJsonAsync(Adresa(p), new PrihlaskaKapitanaVstup(p.Joy, Souhlas: true), Json);
        Assert.Equal(PrihlaskaKapitana.Ceka, await ChybaAsync(stara));
    }

    [Fact]
    public async Task Pozvanka_z_prihlasky_az_po_schvaleni()
    {
        var p = await PoleAsync();
        var (klient, ja) = await UcetAsync("Jana Nováková");
        await VazbaAsync(p.Joy, ja, RoleKLodi.Kapitan);

        var ok = await klient.PostAsJsonAsync($"/ja/lode/{p.Joy}/pozvanka", new PozvankaLodiVstup("Eva"), Json);
        Assert.Equal(HttpStatusCode.Created, ok.StatusCode);
        var pozvanka = await ok.Content.ReadFromJsonAsync<PozvankaLodiDto>(Json);
        Assert.StartsWith("/klic#kod=", pozvanka!.Adresa);
        Assert.False(string.IsNullOrEmpty(pozvanka.KratkyKod));

        var (cizi, _) = await UcetAsync("Cizí Člověk");
        Assert.Equal(HttpStatusCode.Forbidden,
            (await cizi.PostAsJsonAsync($"/ja/lode/{p.Joy}/pozvanka", new PozvankaLodiVstup(), Json)).StatusCode);

        // Loď, kterou rozhodčí ještě nepřijal: telefony až po schválení.
        await using (var scope = fixture.Services.CreateAsyncScope())
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Prihlasky
                .Where(x => x.LodId == p.Joy).ExecuteUpdateAsync(s => s.SetProperty(x => x.Stav, StavPrihlasky.Ceka));
        var ceka = await klient.PostAsJsonAsync($"/ja/lode/{p.Joy}/pozvanka", new PozvankaLodiVstup(), Json);
        Assert.Equal(HttpStatusCode.Conflict, ceka.StatusCode);
        Assert.Equal(PosadkaLodi.AzPoSchvaleni, await ChybaAsync(ceka));
    }

    [Fact]
    public async Task Lod_bez_letosni_prihlasky_predvyplni_lonskou_kategorii_a_kapitana()
    {
        // PL11-1, PL11-3: loňská kategorie, jen když letos existuje; kapitán z minulé regaty.
        var p = await PoleAsync();
        var (klient, ucet) = await UcetAsync("Loňský kapitán");
        int vlnka, boure;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var z = Guid.NewGuid().ToString("N")[..8];
            var loni = new Serie { Slug = $"pl11-{z}", Nazev = "Loni", Rok = 2026, Publikovano = true };
            db.Serie.Add(loni);
            var kapitan = new Osoba { Jmeno = "Loňský", Prijmeni = $"Kapitán {z}", UserId = ucet };
            db.Osoby.Add(kapitan);
            await db.SaveChangesAsync();
            var race = new Kategorie { SerieId = loni.Id, Nazev = "Race" };
            var zrusena = new Kategorie { SerieId = loni.Id, Nazev = "Kajuty loni" };
            db.Kategorie.AddRange(race, zrusena);
            var v = new Lod { Nazev = $"Vlnka {z}", MajitelId = kapitan.Id, PoznavaciZnak = "modrý trup" };
            var b = new Lod { Nazev = $"Bouře {z}", MajitelId = kapitan.Id };
            db.Lode.AddRange(v, b);
            var regata = new Zavod
            {
                SerieId = loni.Id, Slug = "loni", Nazev = "Loňská", Datum = new DateOnly(2026, 6, 1),
                Stav = StavZavodu.Odjety, Publikovano = true,
            };
            db.Zavody.Add(regata);
            await db.SaveChangesAsync();
            var pv = new Prihlaska { SerieId = loni.Id, LodId = v.Id, KategorieId = race.Id, Stav = StavPrihlasky.Schvalena };
            var pb = new Prihlaska { SerieId = loni.Id, LodId = b.Id, KategorieId = zrusena.Id, Stav = StavPrihlasky.Schvalena };
            db.Prihlasky.AddRange(pv, pb);
            await db.SaveChangesAsync();
            db.Ucasti.Add(new Ucast
            {
                ZavodId = regata.Id, PrihlaskaId = pv.Id, Stav = StavUcasti.Prihlasena,
                KormidelnikId = kapitan.Id, PocetOsob = 3,
            });
            await db.SaveChangesAsync();
            (vlnka, boure) = (v.Id, b.Id);
        }
        await VazbaAsync(vlnka, ucet, RoleKLodi.Majitel);
        await VazbaAsync(boure, ucet, RoleKLodi.Majitel);

        var lode = (await klient.GetFromJsonAsync<List<LodKapitanaNaRegatuDto>>(Adresa(p), Json))!;
        var v2 = lode.Single(l => l.LodId == vlnka);
        Assert.Null(v2.Rocnik);
        Assert.Equal("Race", v2.Kategorie);
        Assert.Equal($"u:{ucet}", v2.KapitanZMinula);
        Assert.Equal(3, v2.PocetOsobZMinula);
        Assert.Equal("modrý trup", v2.PoznavaciZnak);
        // Loňská kategorie letos není: výběr zůstane prázdný.
        Assert.Null(lode.Single(l => l.LodId == boure).Kategorie);
    }

    [Fact]
    public async Task Pujcena_lod_dostane_qr_jen_na_regatu_po_schvaleni()
    {
        // NA8-4 (Filip 15. 12. 2026: „Ano, i půjčená“): kdo si loď z půjčovny
        // přihlásil, vydá telefonům QR na tu regatu, až rozhodčí přihlášku schválí.
        var p = await PoleAsync();
        int pujcovni;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var serie = await db.Serie.SingleAsync(x => x.Slug == p.Slug);
            var majitel = new Osoba { Jmeno = "Půjčovna", Prijmeni = p.Slug };
            db.Osoby.Add(majitel);
            await db.SaveChangesAsync();
            var lod = new Lod { Nazev = $"Půjčovní {p.Slug}", MajitelId = majitel.Id, Pujcovni = true };
            db.Lode.Add(lod);
            await db.SaveChangesAsync();
            db.Prihlasky.Add(new Prihlaska
            {
                SerieId = serie.Id, LodId = lod.Id, Stav = StavPrihlasky.Schvalena,
                KategorieId = await db.Kategorie.Where(k => k.SerieId == serie.Id).Select(k => k.Id).FirstAsync(),
            });
            await db.SaveChangesAsync();
            pujcovni = lod.Id;
        }
        var (klient, _) = await UcetAsync("Kormidelník Z Půjčovny");
        var podana = await klient.PostAsJsonAsync(Adresa(p),
            new PrihlaskaKapitanaVstup(pujcovni, Souhlas: true, Druh: DruhLodiNaRegatu.ZPujcovny), Json);
        Assert.Equal(HttpStatusCode.Created, podana.StatusCode);

        var naRegatu = new PozvankaLodiVstup("Eva", p.Slug, "zkusebni");
        var ceka = await klient.PostAsJsonAsync($"/ja/lode/{pujcovni}/pozvanka", naRegatu, Json);
        Assert.Equal(HttpStatusCode.Conflict, ceka.StatusCode);
        Assert.Equal(PosadkaLodi.AzPoSchvaleni, await ChybaAsync(ceka));

        Assert.Null((await SchvalAsync(p, pujcovni, rozhodci: true)).Chyba);
        var ok = await klient.PostAsJsonAsync($"/ja/lode/{pujcovni}/pozvanka", naRegatu, Json);
        Assert.Equal(HttpStatusCode.Created, ok.StatusCode);
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            // QR jen na regatu: stálý klíč půjčovní loď nemá.
            Assert.Equal(p.ZavodId, await db.Pozvanky.Where(x => x.LodId == pujcovni).Select(x => x.ZavodId).SingleAsync());
        }

        // Bez regaty zůstává pravidlo půjčovní lodi, cizí účet nedostane nic.
        var bezRegaty = await klient.PostAsJsonAsync($"/ja/lode/{pujcovni}/pozvanka", new PozvankaLodiVstup(), Json);
        Assert.Equal(KliceSprava.PujcovniBezStalehoKlice, await ChybaAsync(bezRegaty));
        var (cizi, _) = await UcetAsync("Cizí Člověk");
        Assert.Equal(HttpStatusCode.Conflict,
            (await cizi.PostAsJsonAsync($"/ja/lode/{pujcovni}/pozvanka", naRegatu, Json)).StatusCode);
    }
}
