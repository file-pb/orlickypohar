using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Upozorneni;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// E-maily odcházejí po dávkách (Filip 11. 12. 2026): co se nevejde, čeká
/// ve frontě, a další dávka jede, až starší maily vypadnou z okna. Hodiny
/// jsou v roce 3000, aby okno nezachytilo maily ostatních testů; vlastní
/// úkoly jsou nejstarší ve frontě a na konci se smažou.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PostaDavkaTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(3000, 1, 1, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task Posle_davku_a_zbytek_az_po_okne()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var cas = new ZastavenyCas(Ted);
        var sprava = new UpozorneniSprava(db, cas);

        var pocet = PostaDavka.Davka + 5;
        var ukoly = Enumerable.Range(0, pocet).Select(i => new Odeslani
        {
            Druh = DruhOdeslani.Email, Odber = $"{znacka}-{i}@example.test", Titulek = "Přihláška",
            Text = "Text", VzniklV = new DateTimeOffset(1999, 1, 1, 0, 0, 0, TimeSpan.Zero).AddMinutes(i),
        }).ToList();
        db.Odeslani.AddRange(ukoly);
        await db.SaveChangesAsync();
        bool Moje(Odeslani o) => o.Odber.StartsWith(znacka, StringComparison.Ordinal);

        try
        {
            var prvni = (await sprava.CekajiciAsync(default)).Where(Moje).ToList();
            Assert.Equal(PostaDavka.Davka, prvni.Count);

            // Bez zapnuté pošty se maily neberou vůbec.
            Assert.DoesNotContain(await sprava.CekajiciAsync(default, emaily: false), Moje);

            foreach (var u in prvni) u.OdeslanoV = Ted.AddMinutes(-10);
            await db.SaveChangesAsync();
            Assert.DoesNotContain(await sprava.CekajiciAsync(default), Moje);

            cas.Ted = Ted.AddMinutes(79);
            var stav = await sprava.StavPostyAsync(true, default);
            Assert.Equal(PostaDavka.Davka, stav.OdeslanoVOkne);
            Assert.True(stav.Ceka >= 5);
            Assert.Equal(Ted.AddMinutes(80), stav.DalsiDavkaV);
            Assert.DoesNotContain(await sprava.CekajiciAsync(default), Moje);

            cas.Ted = Ted.AddMinutes(81);
            Assert.Equal(5, (await sprava.CekajiciAsync(default)).Count(Moje));
            Assert.Null((await sprava.StavPostyAsync(true, default)).DalsiDavkaV);
        }
        finally
        {
            await db.Odeslani.Where(o => o.Odber.StartsWith(znacka)).ExecuteDeleteAsync();
        }
    }
}
