using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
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
/// Kapitán do appky u stolu přes HTTP, proti reálnému PostgreSQL. Patří
/// k databázi: kapitánství drží zámek řádku lodi a nový účet, vazba
/// i kód musí vzniknout v jedné transakci, nebo vůbec.
/// <para>
/// Hlídá hlavně tři hranice výjimky (Filip, 9. 12. 2026): loď na téhle
/// regatě, loď bez kapitána a účet, který aplikace ještě nezná.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class KapitanUStoluTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task<T> VeScope<T>(Func<IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider);
    }

    /// <summary>
    /// Ročník se dvěma loděmi; na regatu „zahajeni" je přihlášená jen
    /// Anička. Vrací čísla přihlášek Aničky a Bóry.
    /// </summary>
    private async Task<(int Anicka, int Bora)> RocnikAsync(string slug)
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug,
            Nazev: $"Pohár {slug}",
            Rok: 2026,
            Kategorie: [new("Race", 1)],
            Osoby: [new("novak", "Jan", "Novák"), new("svoboda", "Petr", "Svoboda")],
            Lode:
            [
                new("anicka", $"Anička {slug}", "CZE 1", "Fireball", "novak"),
                new("bora", $"Bóra {slug}", "CZE 2", "Vaurien", "svoboda"),
            ],
            Prihlasky: [new("anicka", "Race"), new("bora", "Race")],
            Zavody:
            [
                new(Slug: "zahajeni", Nazev: "Zahájení", Datum: new DateOnly(2026, 4, 25), Poradi: 1,
                    Ucasti: [new("anicka", "novak", null)], Rozjizdky: []),
            ]), Json);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);

        return await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var p = await db.Prihlasky.Where(x => x.Serie!.Slug == slug)
                .Select(x => new { x.Id, x.Lod!.Nazev }).ToListAsync();
            return (p.Single(x => x.Nazev.StartsWith("Anička")).Id, p.Single(x => x.Nazev.StartsWith("Bóra")).Id);
        });
    }

    /// <summary>Přihlášený účet s rolí na regatě (pořadatel) nebo ročníku (rozhodčí).</summary>
    private async Task<HttpClient> KlientAsync(string subjekt, string slug, Role? role)
    {
        var email = $"{subjekt}@priklad.cz";
        await VeScope(async sp =>
        {
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            if (role is { } r)
            {
                var db = sp.GetRequiredService<AppDbContext>();
                var zavod = await db.Zavody.Where(z => z.Serie!.Slug == slug)
                    .Select(z => new { z.Id, z.SerieId }).SingleAsync();
                await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                    zavod.SerieId, r == Role.Organizator ? zavod.Id : null, email, r, default);
            }
            return 0;
        });
        return fixture.KlientJako(subjekt);
    }

    private static string Cesta(string slug, int prihlaska) =>
        $"/sprava/serie/{slug}/zastavky/zahajeni/lode/{prihlaska}/kapitan-u-stolu";

    [Fact]
    public async Task Poradatel_zalozi_kapitana_a_dostane_kod_k_jeho_uctu()
    {
        const string slug = "u-stolu-poradatel";
        var (anicka, _) = await RocnikAsync(slug);
        var klient = await KlientAsync("u-stolu-poradatel", slug, Role.Organizator);

        var odpoved = await klient.PostAsJsonAsync(Cesta(slug, anicka),
            new KapitanUStoluVstup("novy-kapitan-1", "lucie@priklad.cz", "Lucie Kučera"), Json);

        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
        var kod = await odpoved.Content.ReadFromJsonAsync<NapojeniKodDto>(Json);
        Assert.False(string.IsNullOrEmpty(kod!.Kod));

        await VeScope(async sp =>
        {
            var db = sp.GetRequiredService<AppDbContext>();
            var ucet = await db.Vazby.Include(v => v.Uzivatel)
                .SingleAsync(v => v.Issuer == TestoveTokeny.Vydavatel && v.Subject == "novy-kapitan-1");
            Assert.Equal("lucie@priklad.cz", ucet.Uzivatel!.Email);

            var vazba = await db.VazbyKLodim.SingleAsync(v => v.UzivatelId == ucet.UzivatelId);
            Assert.Equal(RoleKLodi.Kapitan, vazba.Role);
            Assert.Equal(PuvodVazby.UStolu, vazba.Puvod);

            // Kód patří novému účtu: telefon, který ho uplatní, jede na kapitánovi.
            var napojeni = await sp.GetRequiredService<KliceUctuSprava>().NapojAsync(kod.Kod, "test", default);
            Assert.NotNull(napojeni);
            return 0;
        });
    }

    [Fact]
    public async Task Rozhodci_smi_taky()
    {
        const string slug = "u-stolu-rozhodci";
        var (anicka, _) = await RocnikAsync(slug);
        var klient = await KlientAsync("u-stolu-rozhodci", slug, Role.Rozhodci);

        var odpoved = await klient.PostAsJsonAsync(Cesta(slug, anicka),
            new KapitanUStoluVstup("novy-kapitan-2", "petr@priklad.cz"), Json);

        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
    }

    [Fact]
    public async Task Bez_role_je_403()
    {
        const string slug = "u-stolu-bez-role";
        var (anicka, _) = await RocnikAsync(slug);
        var klient = await KlientAsync("u-stolu-bez-role", slug, null);

        var odpoved = await klient.PostAsJsonAsync(Cesta(slug, anicka),
            new KapitanUStoluVstup("novy-kapitan-3", "x@priklad.cz"), Json);

        Assert.Equal(HttpStatusCode.Forbidden, odpoved.StatusCode);
    }

    [Fact]
    public async Task Lod_ktera_na_regate_neni_je_404()
    {
        const string slug = "u-stolu-mimo";
        var (_, bora) = await RocnikAsync(slug);
        var klient = await KlientAsync("u-stolu-mimo", slug, Role.Organizator);

        var odpoved = await klient.PostAsJsonAsync(Cesta(slug, bora),
            new KapitanUStoluVstup("novy-kapitan-4", "x@priklad.cz"), Json);

        Assert.Equal(HttpStatusCode.NotFound, odpoved.StatusCode);
    }

    [Fact]
    public async Task Lod_s_kapitanem_ani_znamy_ucet_neprojdou()
    {
        const string slug = "u-stolu-hranice";
        var (anicka, _) = await RocnikAsync(slug);
        var klient = await KlientAsync("u-stolu-hranice", slug, Role.Organizator);

        // Známý účet: pořadatel, který zná cizí `sub`, nesmí dostat QR k cizímu účtu.
        var znamy = await klient.PostAsJsonAsync(Cesta(slug, anicka),
            new KapitanUStoluVstup("u-stolu-hranice", "x@priklad.cz"), Json);
        Assert.Equal(HttpStatusCode.BadRequest, znamy.StatusCode);

        // První kapitán projde, druhý už ne — přepsat ho smí jen správce ročníku.
        var prvni = await klient.PostAsJsonAsync(Cesta(slug, anicka),
            new KapitanUStoluVstup("novy-kapitan-5", "a@priklad.cz"), Json);
        Assert.Equal(HttpStatusCode.OK, prvni.StatusCode);

        var druhy = await klient.PostAsJsonAsync(Cesta(slug, anicka),
            new KapitanUStoluVstup("novy-kapitan-6", "b@priklad.cz"), Json);
        Assert.Equal(HttpStatusCode.BadRequest, druhy.StatusCode);

        await VeScope(async sp =>
        {
            // Odmítnutý pokus nesmí nechat účet bez lodi.
            var db = sp.GetRequiredService<AppDbContext>();
            Assert.False(await db.Vazby.AnyAsync(v => v.Subject == "novy-kapitan-6"));
            return 0;
        });
    }
}
