using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Pocasi;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Push „déšť do hodiny" proti reálnému PostgreSQL: že se stav a push
/// uloží spolu, že jde jednou za ročník a že zrušená regata ani noc nic
/// nespustí. Pravidla rozhodnutí zkouší <see cref="DestDoHodinyTests"/>.
/// <para>
/// <b>Databázi sdílí celá kolekce</b>, a regaty jiných testů mohou mít
/// tentýž den — proto se počítají jen pushe na vlastní odběr ročníku.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class HlidaniDesteTests(PostgresFixture fixture)
{
    /// <summary>Den, který jiný test nepoužívá: 3. 8. 2031, poledne v Praze.</summary>
    private static readonly DateOnly Den = new(2031, 8, 3);
    private static readonly DateTimeOffset Poledne = new(2031, 8, 3, 10, 0, 0, TimeSpan.Zero);

    private static List<KrokRadaru> Mokro(int dbz = 30) =>
        Enumerable.Range(0, 7).Select(i => new KrokRadaru(i * 10, i == 2 ? dbz : null)).ToList();

    private static List<KrokRadaru> Sucho() =>
        Enumerable.Range(0, 7).Select(i => new KrokRadaru(i * 10, null)).ToList();

    private async Task<string> RocnikAsync(string slug, params (string Slug, StavZavodu Stav)[] regaty)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var serie = new Api.Features.Serial.Serie { Nazev = $"Pohár {slug}", Slug = slug, Rok = 2031 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();
        var poradi = 1;
        foreach (var (s, stav) in regaty)
            db.Zavody.Add(new Zavod { SerieId = serie.Id, Nazev = $"Regata {s}", Slug = s, Datum = Den, Stav = stav, Poradi = poradi++ });
        await db.SaveChangesAsync();
        return slug;
    }

    private async Task ZpracujAsync(List<KrokRadaru> kroky, DateTimeOffset ted)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        await HlidaniDesteUloha.ZpracujAsync(
            sp.GetRequiredService<AppDbContext>(), sp.GetRequiredService<UpozorneniSprava>(), kroky, ted, default);
    }

    private async Task<List<Odeslani>> PusheAsync(string serie)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<AppDbContext>().Odeslani
            .Where(o => o.Odber == Odbery.Serie(serie)).ToListAsync();
    }

    [Fact]
    public async Task Dest_posle_jeden_push_na_rocnik_i_pri_dvou_regatach()
    {
        var serie = await RocnikAsync("dest-dve", ("dest-dve-a", StavZavodu.Vypsany), ("dest-dve-b", StavZavodu.Potvrzeny));

        await ZpracujAsync(Mokro(), Poledne);
        // Další takt, pořád prší: stav je v databázi, takže znovu nic.
        await ZpracujAsync(Mokro(), Poledne.AddMinutes(5));

        var pushe = await PusheAsync(serie);
        var push = Assert.Single(pushe);
        Assert.Equal("Regata dest-dve-a", push.Titulek);
        Assert.Equal("Do 20 minut začne u Orlíku pršet. Podle radaru ČHMÚ.", push.Text);
        Assert.Equal("/serie/dest-dve/zavody/dest-dve-a", push.Cesta);
    }

    [Fact]
    public async Task Zrusena_regata_se_nehlida()
    {
        var serie = await RocnikAsync("dest-zrusena", ("dest-zrusena-a", StavZavodu.Zruseny));
        await ZpracujAsync(Mokro(), Poledne);
        Assert.Empty(await PusheAsync(serie));
    }

    [Fact]
    public async Task V_noci_se_nikoho_nebudi()
    {
        var serie = await RocnikAsync("dest-noc", ("dest-noc-a", StavZavodu.Vypsany));
        // 23:00 v Praze (21:00 UTC v létě).
        await ZpracujAsync(Mokro(), new DateTimeOffset(2031, 8, 3, 21, 0, 0, TimeSpan.Zero));
        Assert.Empty(await PusheAsync(serie));
    }

    [Fact]
    public async Task Po_hodine_sucha_prijde_dalsi_dest()
    {
        var serie = await RocnikAsync("dest-znovu", ("dest-znovu-a", StavZavodu.Vypsany));
        await ZpracujAsync(Mokro(), Poledne);
        await ZpracujAsync(Sucho(), Poledne.AddMinutes(10));
        await ZpracujAsync(Sucho(), Poledne.AddMinutes(70));
        await ZpracujAsync(Mokro(44), Poledne.AddMinutes(75));

        var pushe = await PusheAsync(serie);
        Assert.Equal(2, pushe.Count);
        Assert.Contains(pushe, p => p.Text.Contains("silně"));
    }
}
