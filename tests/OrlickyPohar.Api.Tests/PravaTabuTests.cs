using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>NA5: tab jen tomu, koho server pustí</b> (14. 12. 2026). Pravda leží
/// v <c>data/prava-tabu.json</c>: kdo smí na který tab správy ročníku.
/// Webový test <c>web/testy/prava-tabu.test.ts</c> hlídá, že ho nabídka
/// opisuje; tenhle, že ho server drží — data tabu pustí každému, kdo ho má,
/// a ostatní odmítne. Slib naprázdno i schovaný tab tím spadnou na jedné
/// ze stran.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PravaTabuTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private sealed record Tab(string Web, string Api);
    private sealed record Identita(Role? Role, string? Rozsah, string[] Smi);
    private sealed record Soubor(Dictionary<string, Tab> Taby, Dictionary<string, Identita> Identity);

    private static Soubor Nacti() => JsonSerializer.Deserialize<Soubor>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Data", "prava-tabu.json")), Json)!;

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
                new(Slug: "regata", Nazev: "Regata", Datum: new DateOnly(2026, 4, 25), Poradi: 1,
                    Ucasti: [new("anicka", "novak", null)], Rozjizdky: []),
            ]), Json);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
    }

    private async Task<HttpClient> KlientAsync(string subjekt, Identita i, string slug, string jiny)
    {
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var sp = scope.ServiceProvider;
            var uzivatel = await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
                TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", $"{subjekt}@priklad.cz",
                TimeProvider.System, default);
            if (i.Role is { } role)
            {
                var db = sp.GetRequiredService<AppDbContext>();
                var cil = i.Rozsah == "jiny-rocnik" ? jiny : slug;
                var z = await db.Zavody.Where(x => x.Serie!.Slug == cil && x.Slug == "regata")
                    .Select(x => new { x.Id, x.SerieId }).SingleAsync();
                db.Opravneni.Add(new Opravneni
                {
                    UzivatelId = uzivatel.Id,
                    Role = role,
                    SerieId = i.Rozsah == "web" ? null : z.SerieId,
                    ZavodId = i.Rozsah == "regata" ? z.Id : null,
                    UdelenoV = DateTimeOffset.UtcNow,
                });
                await db.SaveChangesAsync();
            }
        }
        return fixture.KlientJako(subjekt);
    }

    [Fact]
    public async Task Tab_pusti_server_prave_temu_komu_ho_web_nabidne()
    {
        var soubor = Nacti();
        var slug = $"na5-{Guid.NewGuid():N}"[..16];
        var jiny = slug + "-j";
        await RocnikAsync(slug);
        await RocnikAsync(jiny);

        var rozpory = new List<string>();
        foreach (var (jmeno, identita) in soubor.Identity)
        {
            var klient = await KlientAsync($"{slug}-{jmeno}", identita, slug, jiny);
            foreach (var (tab, cesta) in soubor.Taby)
            {
                var odpoved = await klient.GetAsync($"/sprava/serie/{slug}{cesta.Api}");
                var pusti = odpoved.IsSuccessStatusCode;
                if (!pusti && odpoved.StatusCode is not (HttpStatusCode.Forbidden or HttpStatusCode.NotFound))
                    rozpory.Add($"{jmeno} × {tab}: nečekaná odpověď {(int)odpoved.StatusCode}");
                else if (pusti != identita.Smi.Contains(tab))
                    rozpory.Add($"{jmeno} × {tab}: soubor říká {(identita.Smi.Contains(tab) ? "smí" : "nesmí")}, " +
                                $"server {(pusti ? "pustil" : "odmítl")} ({(int)odpoved.StatusCode})");
            }
        }
        Assert.True(rozpory.Count == 0, string.Join("\n", rozpory));
    }
}
