using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;
/// <summary>
/// <b>Dva přepínače pořadatelského týmu</b> (UR9, 14. 12. 2026) přes HTTP:
/// zapíná je rozhodčí, pořadatel si právo nepřidá, a uznat bez zápisu nejde
/// ani z okna regaty, ani z formuláře termínu.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PoradatelskyTymTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task<T> VeScope<T>(Func<IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider);
    }

    /// <summary>Ročník se dvěma regatami; „zahajeni" je ta, o kterou jde.</summary>
    private async Task RocnikAsync(string slug)
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug,
            Nazev: $"Pohár {slug}",
            Rok: 2026,
            Kategorie: [new("Race", 1)],
            Osoby: [new("novak", "Jan", "Novák")],
            Lode: [new("anicka", $"Anička {slug}", "CZE 1", "Fireball", "novak")],
            Prihlasky: [new("anicka", "Race")],
            Zavody:
            [
                new(Slug: "zahajeni", Nazev: "Zahájení", Datum: new DateOnly(2026, 4, 25), Poradi: 1,
                    Ucasti: [new("anicka", "novak", null)], Rozjizdky: []),
                new(Slug: "jina", Nazev: "Jiná", Datum: new DateOnly(2026, 5, 25), Poradi: 2,
                    Ucasti: [], Rozjizdky: []),
            ]), Json);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
    }

    /// <summary>Přihlášený účet; role na regatě (pořadatel) nebo na ročníku.</summary>
    private async Task<HttpClient> KlientAsync(string subjekt, string slug, Role? role, string zavod = "zahajeni")
    {
        var email = $"{subjekt}@priklad.cz";
        await VeScope(async sp =>
        {
            await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);
            if (role is { } r)
            {
                var db = sp.GetRequiredService<AppDbContext>();
                var z = await db.Zavody.Where(x => x.Serie!.Slug == slug && x.Slug == zavod)
                    .Select(x => new { x.Id, x.SerieId }).SingleAsync();
                await sp.GetRequiredService<OpravneniSprava>().UdelAsync(
                    z.SerieId, r == Role.Organizator ? z.Id : null, email, r, default);
            }
            return 0;
        });
        return fixture.KlientJako(subjekt);
    }


    private static string Cesta(string slug) => $"/sprava/serie/{slug}/zastavky/zahajeni/poradatelsky-tym";

    private Task<(bool Zapisuje, bool Uznava)> PrepinaceAsync(string slug) => VeScope(async sp =>
    {
        var z = await sp.GetRequiredService<AppDbContext>().Zavody
            .Where(x => x.Serie!.Slug == slug && x.Slug == "zahajeni")
            .Select(x => new { x.PoradatelZapisujeVysledky, x.PoradatelUznava }).SingleAsync();
        return (z.PoradatelZapisujeVysledky, z.PoradatelUznava);
    });

    [Theory]
    [InlineData("rozhodci", Role.Rozhodci)]
    [InlineData("spravce", Role.Spravce)]
    public async Task Rozhodci_a_spravce_prepinace_nastavi(string kdo, Role role)
    {
        var slug = $"tym-{kdo}";
        await RocnikAsync(slug);
        var klient = await KlientAsync($"tym-{kdo}", slug, role);

        Assert.Equal((false, false), await PrepinaceAsync(slug));

        var oba = await klient.PutAsJsonAsync(Cesta(slug), new PoradatelskyTymVstup(true, true), Json);
        Assert.Equal(HttpStatusCode.OK, oba.StatusCode);
        var radek = await oba.Content.ReadFromJsonAsync<ZastavkaRadek>(Json);
        Assert.True(radek!.PoradatelZapisujeVysledky);
        Assert.True(radek.PoradatelUznava);

        // Vypnutý první vezme s sebou i druhý (UR9-5).
        var vypni = await klient.PutAsJsonAsync(Cesta(slug), new PoradatelskyTymVstup(false, true), Json);
        Assert.Equal(HttpStatusCode.OK, vypni.StatusCode);
        Assert.Equal((false, false), await PrepinaceAsync(slug));
    }

    [Fact]
    public async Task Poradatel_ani_posadka_si_pravo_nepridaji()
    {
        const string slug = "tym-cizi";
        await RocnikAsync(slug);
        var poradatel = await KlientAsync("tym-poradatel", slug, Role.Organizator);
        var posadka = await KlientAsync("tym-posadka", slug, role: null);

        Assert.Equal(HttpStatusCode.Forbidden,
            (await poradatel.PutAsJsonAsync(Cesta(slug), new PoradatelskyTymVstup(true, true), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await posadka.PutAsJsonAsync(Cesta(slug), new PoradatelskyTymVstup(true, false), Json)).StatusCode);
        Assert.Equal((false, false), await PrepinaceAsync(slug));
    }

    [Fact]
    public async Task Formular_terminu_uznani_bez_zapisu_odmitne()
    {
        const string slug = "tym-formular";
        await RocnikAsync(slug);
        var rozhodci = await KlientAsync("tym-formular-r", slug, Role.Rozhodci);

        var odpoved = await rozhodci.PutAsJsonAsync($"/sprava/serie/{slug}/zastavky/zahajeni",
            new ZastavkaVstup("Zahájení", new DateOnly(2026, 4, 25),
                PoradatelZapisujeVysledky: false, PoradatelUznava: true), Json);
        Assert.Equal(HttpStatusCode.BadRequest, odpoved.StatusCode);
        Assert.Contains("zvládne sám", await odpoved.Content.ReadAsStringAsync());
        Assert.Equal((false, false), await PrepinaceAsync(slug));

        // Úprava, která přepínače neposílá, projde i u regaty, která má
        // uznání bez zápisu z doby před UR9.
        await VeScope(sp => sp.GetRequiredService<AppDbContext>().Zavody
            .Where(x => x.Serie!.Slug == slug && x.Slug == "zahajeni")
            .ExecuteUpdateAsync(u => u.SetProperty(x => x.PoradatelUznava, true)));
        var prejmenuj = await rozhodci.PutAsJsonAsync($"/sprava/serie/{slug}/zastavky/zahajeni",
            new ZastavkaVstup("Zahájení sezóny", new DateOnly(2026, 4, 25)), Json);
        Assert.Equal(HttpStatusCode.OK, prejmenuj.StatusCode);
    }
}
