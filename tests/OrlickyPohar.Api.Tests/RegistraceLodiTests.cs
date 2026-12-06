using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Registrace nové lodi z účtu kapitána (`POST /ja/serie/{serie}/prihlaska`)
/// proti reálnému PostgreSQL. Hlídá hlavně to, co by otevřelo cizí data:
/// známou loď ani osobu se stejným jménem registrace nepřevezme.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class RegistraceLodiTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    /// <summary>Publikovaný ročník s jednou známou lodí Jana Nováka.</summary>
    private async Task<string> RocnikAsync()
    {
        var slug = $"registrace-{Guid.NewGuid():N}"[..24];
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug,
            Nazev: $"Pohár {slug}",
            Rok: 2027,
            Kategorie: [new("Race", 1), new("Nad7m", 2)],
            Osoby: [new("novak", "Jan", "Novák")],
            Lode: [new("a", $"Známá {slug}", null, null, "novak")],
            Prihlasky: [new("a", "Race")],
            Zavody: []), Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Serie.Where(s => s.Slug == slug).ExecuteUpdateAsync(s => s.SetProperty(x => x.Publikovano, true));
        return slug;
    }

    private async Task<HttpClient> KapitanAsync()
    {
        var subjekt = $"kapitan-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, "Jan Novák", $"{subjekt}@example.test");
        // Účet vzniká prvním přihlášením — web volá /ja na každé stránce.
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        return klient;
    }

    private static RegistraceLodiVstup Vstup(string lod, string kategorie = "Nad7m") =>
        new("Jan", "Novák", "+420 777 000 111", lod, kategorie, "CZE 7", "Bavaria 32");

    [Fact]
    public async Task Ctvrta_cekajici_lod_na_jeden_ucet_neprojde()
    {
        var slug = await RocnikAsync();
        var klient = await KapitanAsync();
        for (var i = 0; i < RegistraceLodi.NejvicCekajicich; i++)
        {
            var ok = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska",
                Vstup($"Strop {i} {Guid.NewGuid():N}"[..20]), Json);
            Assert.Equal(HttpStatusCode.Created, ok.StatusCode);
        }

        var ctvrta = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska",
            Vstup($"Strop X {Guid.NewGuid():N}"[..20]), Json);
        Assert.Equal(HttpStatusCode.BadRequest, ctvrta.StatusCode);
        Assert.Contains("tři tvoje lodě", await ctvrta.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Nova_lod_ceka_na_schvaleni_a_patri_uctu()
    {
        var slug = await RocnikAsync();
        var klient = await KapitanAsync();
        var nazev = $"Nová {Guid.NewGuid():N}"[..20];

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska", Vstup(nazev), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);
        var dto = await odpoved.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json);
        Assert.Equal(StavPrihlasky.Ceka, dto!.Stav);

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var prihlaska = await db.Prihlasky.Include(p => p.Lod!).ThenInclude(l => l.Majitel)
            .Include(p => p.Zmeny).SingleAsync(p => p.Id == dto.Prihlaska);
        var vazba = await db.VazbyKLodim.SingleAsync(v => v.LodId == prihlaska.LodId);

        Assert.Equal(StavPrihlasky.Ceka, prihlaska.Stav);
        Assert.Single(prihlaska.Zmeny);
        Assert.Equal(RoleKLodi.Majitel, vazba.Role);
        Assert.Equal(PuvodVazby.Registrace, vazba.Puvod);
        Assert.Equal(vazba.UzivatelId, prihlaska.Lod!.Majitel!.UserId);

        // V přehledu ročníku čeká ve frontě, odkud ji rozhodčí schválí.
        var ceka = await db.Prihlasky.CountAsync(p => p.Serie!.Slug == slug && p.Stav == StavPrihlasky.Ceka);
        Assert.Equal(1, ceka);
    }

    [Fact]
    public async Task Znamou_lod_registrace_neprevezme()
    {
        var slug = await RocnikAsync();
        var klient = await KapitanAsync();

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska", Vstup($"Známá {slug}", "Race"), Json);

        Assert.Equal(HttpStatusCode.BadRequest, odpoved.StatusCode);
        Assert.Contains("už v evidenci je", await odpoved.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Osobu_se_stejnym_jmenem_registrace_neprivlastni()
    {
        // V ročníku je Jan Novák z importu. Kdo se zaregistruje jako Jan
        // Novák, dostane vlastní osobu — jinak by mu patřily i Novákovy lodě.
        var slug = await RocnikAsync();
        var klient = await KapitanAsync();
        var nazev = $"Jiná {Guid.NewGuid():N}"[..20];

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska", Vstup(nazev), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znama = await db.Lode.Include(l => l.Majitel).SingleAsync(l => l.Nazev == $"Známá {slug}");
        var nova = await db.Lode.Include(l => l.Majitel).SingleAsync(l => l.Nazev == nazev);

        Assert.NotEqual(znama.MajitelId, nova.MajitelId);
        Assert.Null(znama.Majitel!.UserId);
        Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == znama.Id));
    }

    [Fact]
    public async Task Bez_prihlaseni_nejde()
    {
        var slug = await RocnikAsync();
        var odpoved = await fixture.CreateClient()
            .PostAsJsonAsync($"/ja/serie/{slug}/prihlaska", Vstup("Kdokoliv"), Json);
        Assert.Equal(HttpStatusCode.Unauthorized, odpoved.StatusCode);
    }

    [Fact]
    public async Task Sprava_vidi_jestli_ma_majitel_potvrzeny_email()
    {
        var slug = await RocnikAsync();
        var subjekt = $"kapitan-{Guid.NewGuid():N}";
        var email = $"{subjekt}@example.test";
        var neovereny = fixture.KlientJako(subjekt, "Jan Novák", email, emailOvereno: false);
        (await neovereny.GetAsync("/ja")).EnsureSuccessStatusCode();
        var nazev = $"Nová {Guid.NewGuid():N}"[..20];
        var odpoved = await neovereny.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska", Vstup(nazev), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);

        async Task<List<PrihlaskaRocnikuDto>> SeznamAsync()
        {
            await using var scope = fixture.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var serieId = await db.Serie.Where(s => s.Slug == slug).Select(s => s.Id).SingleAsync();
            return (await scope.ServiceProvider.GetRequiredService<PrihlaskyRocnikuSprava>()
                .SeznamAsync(serieId, PrihlaskyRocniku.Kdo.Rozhodci, default)).Lode;
        }

        var lode = await SeznamAsync();
        // Loď z importu majitele s účtem nemá.
        Assert.Null(lode.Single(l => l.Lod.StartsWith("Známá")).Ucet);
        var nova = lode.Single(l => l.Lod == nazev);
        Assert.Equal(new UcetMajiteleDto(email, false), nova.Ucet);

        // Po potvrzení adresy se to srovná při dalším přihlášení.
        var overeny = fixture.KlientJako(subjekt, "Jan Novák", email, emailOvereno: true);
        (await overeny.GetAsync("/ja")).EnsureSuccessStatusCode();
        Assert.Equal(new UcetMajiteleDto(email, true), (await SeznamAsync()).Single(l => l.Lod == nazev).Ucet);
    }

    [Fact]
    public async Task Rozhodci_kategorii_pri_schvaleni_potvrdi_nebo_zmeni()
    {
        var slug = await RocnikAsync();
        var klient = await KapitanAsync();
        var nazev = $"Nová {Guid.NewGuid():N}"[..20];
        var dto = await (await klient.PostAsJsonAsync($"/ja/serie/{slug}/prihlaska", Vstup(nazev, "Nad7m"), Json))
            .Content.ReadFromJsonAsync<RegistraceLodiDto>(Json);

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var sprava = scope.ServiceProvider.GetRequiredService<PrihlaskyRocnikuSprava>();
        var serieId = await db.Serie.Where(s => s.Slug == slug).Select(s => s.Id).SingleAsync();
        var rozhodci = await db.Uzivatele.Select(u => u.Id).FirstAsync();

        // Neznámá kategorie neprojde a nic se nezmění.
        var (_, chyba) = await sprava.PrepniAsync(serieId, dto!.Prihlaska,
            new ZmenaPrihlaskyVstup(StavPrihlasky.Schvalena, null, "Neexistuje"), PrihlaskyRocniku.Kdo.Rozhodci, rozhodci, default);
        Assert.NotNull(chyba);

        var (lod, chyba2) = await sprava.PrepniAsync(serieId, dto.Prihlaska,
            new ZmenaPrihlaskyVstup(StavPrihlasky.Schvalena, null, "Race"), PrihlaskyRocniku.Kdo.Rozhodci, rozhodci, default);
        Assert.Null(chyba2);
        Assert.Equal((StavPrihlasky.Schvalena, "Race"), (lod!.Stav, lod.Kategorie));

        // Schválenou loď takhle přeřadit nejde — to je práce správce.
        var (_, chyba3) = await sprava.PrepniAsync(serieId, dto.Prihlaska,
            new ZmenaPrihlaskyVstup(StavPrihlasky.Deaktivovana, null, "Nad7m"), PrihlaskyRocniku.Kdo.Rozhodci, rozhodci, default);
        Assert.NotNull(chyba3);
    }
}
