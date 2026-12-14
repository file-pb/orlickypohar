using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Boje;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Zkrátit dráhu z telefonu</b> (ST6, Filip 14. 12. 2026). Server
/// zkrácení uměl od října, jen ho nikdo nevolal: appka teď posílá čas
/// klepnutí, lodím odejde push a veřejná trať vydá své id, aby appka měla
/// kam zkrácení poslat.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ZkraceniDrahyTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 10, 0, 0, TimeSpan.Zero);

    private sealed class ZadneUloziste : OrlickyPohar.Api.Features.Fotky.IUloziste
    {
        public bool Pripraveno => true;
        public string? VerejnaAdresa => "https://foto.example";
        public Task<Stream?> CtiAsync(string klic, CancellationToken ct) => Task.FromResult<Stream?>(null);
        public Task UlozAsync(string klic, byte[] data, string typ, CancellationToken ct, string? cache = null) =>
            Task.CompletedTask;
        public Task SmazAsync(string klic, CancellationToken ct) => Task.CompletedTask;
    }

    private record Pole(
        AppDbContext Db, TratSprava Trate, Serie Serie, Zavod Zavod, Trat Trat,
        PrvekTrati Navetrna, PrvekTrati Cil, Guid Kdo);

    /// <summary>Běžící 3. rozjížďka s přijatou tratí: Návětrná 1, pak cíl.</summary>
    private async Task<Pole> PoleAsync()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var klic = Guid.NewGuid().ToString("N")[..8];

        var serie = new Serie { Slug = $"zkraceni-{klic}", Nazev = "Zkrácení", Rok = 2027, Publikovano = true };
        var kdo = new Uzivatel { Id = Guid.CreateVersion7(), Zobrazovane = "Rozhodčí", ZalozenV = Ted };
        db.AddRange(serie, kdo);
        await db.SaveChangesAsync();

        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr",
            Datum = new DateOnly(2027, 5, 15), Publikovano = true,
        };
        db.Add(zavod);
        await db.SaveChangesAsync();

        var rozjizdka = new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = 3, Stav = StavRozjizdky.Probiha, StartV = Ted.AddMinutes(-30),
        };
        Boje Znacka(string nazev, int poradi) => new()
        {
            ZavodId = zavod.Id, Nazev = nazev, Poradi = poradi, Sirka = 49.5, Delka = 14.3,
            PostavenaV = Ted.AddHours(-2), PostavilId = kdo.Id,
        };
        var navetrna = Znacka("Návětrná 1", 1);
        var cilLeva = Znacka("Cíl levá", 2);
        var cilPrava = Znacka("Cíl pravá", 3);
        db.AddRange(rozjizdka, navetrna, cilLeva, cilPrava);
        await db.SaveChangesAsync();

        var trat = new Trat
        {
            ZavodId = zavod.Id, RozjizdkaId = rozjizdka.Id, ZalozenaV = Ted.AddHours(-2),
            Stav = StavTrati.Prijato, PrijatoV = Ted.AddHours(-1), PrijalId = kdo.Id,
        };
        db.Add(trat);
        await db.SaveChangesAsync();

        var prvekNavetrna = new PrvekTrati
        {
            TratId = trat.Id, Typ = TypPrvku.OtocnaBoje, Poradi = 1, BojeAId = navetrna.Id,
        };
        var prvekCil = new PrvekTrati
        {
            TratId = trat.Id, Typ = TypPrvku.Cil, Poradi = 2, BojeAId = cilLeva.Id, BojeBId = cilPrava.Id,
        };
        db.AddRange(prvekNavetrna, prvekCil);
        await db.SaveChangesAsync();

        var trate = new TratSprava(db, new ZastavenyCas(Ted), new ZadneUloziste());
        return new Pole(db, trate, serie, zavod, trat, prvekNavetrna, prvekCil, kdo.Id);
    }

    private static Task<List<Odeslani>> PushAsync(Pole p) => p.Db.Odeslani
        .Where(o => o.Odber == Odbery.Zavod(p.Serie.Slug, "jarni-vitr"))
        .OrderBy(o => o.Id)
        .ToListAsync();

    /// <summary>
    /// <b>Čas je čas klepnutí</b> a lodě dostanou push se jménem značky
    /// v prvním pádě (ST6-2, ST6-4). Druhé doručení téhož zkrácení —
    /// fronta ho pošle znovu, když se ztratí odpověď — push neopakuje.
    /// </summary>
    [Fact]
    public async Task Zkraceni_bere_cas_klepnuti_a_posle_push_jednou()
    {
        var p = await PoleAsync();
        var klepnuto = Ted.AddMinutes(-4);

        Assert.Null(await p.Trate.ZkratAsync(p.Zavod.Id, p.Trat.Id, p.Navetrna.Id, p.Kdo, default, klepnuto));
        Assert.Null(await p.Trate.ZkratAsync(p.Zavod.Id, p.Trat.Id, p.Navetrna.Id, p.Kdo, default, klepnuto));

        await p.Db.Entry(p.Trat).ReloadAsync();
        Assert.Equal(p.Navetrna.Id, p.Trat.ZkracenoUPrvkuId);
        Assert.Equal(klepnuto, p.Trat.ZkracenoV);

        var push = Assert.Single(await PushAsync(p));
        Assert.Equal("Jarní vítr", push.Titulek);
        Assert.Equal("3. rozjížďka: dráha zkrácena, cíl: Návětrná 1.", push.Text);
    }

    /// <summary>
    /// <b>Zrušení zkrácení jde lodím taky</b>: kdo dostal push o novém
    /// cíli, musí vědět, že neplatí (ST6-7).
    /// </summary>
    [Fact]
    public async Task Zruseni_zkraceni_jde_pushem()
    {
        var p = await PoleAsync();
        Assert.Null(await p.Trate.ZkratAsync(p.Zavod.Id, p.Trat.Id, p.Navetrna.Id, p.Kdo, default));
        Assert.Null(await p.Trate.ZrusZkraceniAsync(p.Zavod.Id, p.Trat.Id, default));

        var push = await PushAsync(p);
        Assert.Equal(2, push.Count);
        Assert.Equal("3. rozjížďka: zkrácení zrušeno, jede se celá dráha.", push[1].Text);
    }

    /// <summary>
    /// <b>Veřejná trať vydá své id</b>: appka čte trať touto cestou
    /// a zkrácení posílá na trať, ne na rozjížďku.
    /// </summary>
    [Fact]
    public async Task Verejna_trat_vyda_id_trati()
    {
        var p = await PoleAsync();
        var verejna = await p.Trate.VerejnaAsync(p.Zavod.Id, default, rozjizdka: 3);

        Assert.NotNull(verejna);
        Assert.Equal(p.Trat.Id, verejna!.TratId);
    }
}
