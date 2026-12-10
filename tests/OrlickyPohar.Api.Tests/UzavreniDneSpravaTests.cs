using System.Net;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Okna;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Ukončit záznam poloh smí jen pořadatel regaty</b> (Z3 ze závěru
/// konzilia Lodě živě, oddíl <i>Mimo web: oprava API</i>; 9-rizika chtěla
/// integrační test, ne jen skrytý knoflík na webu).
/// <para>
/// Přes HTTP, protože pravidlo stojí v endpointu: služba <c>OknaSprava</c>
/// práva nezná. Rozhodčí den otevírá i vrací, zavřít ho ale nesmí — dostane
/// 403 a okno dál běží. Pořadatel jiné regaty téhož ročníku taky ne.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class UzavreniDneSpravaTests(PostgresFixture fixture)
{
    /// <summary>Ročník se dvěma regatami, otevřený den na jarní a účet s jednou rolí.</summary>
    private async Task<(string Serie, string Subjekt, string Email, int OknoId)> RocnikAsync(string kdo)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var subjekt = $"uzavreni-{kdo}-{znacka}";
        var email = $"{subjekt}@priklad.cz";
        var serie = $"uzavreni-{znacka}";

        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var rocnik = new Serie { Slug = serie, Nazev = "Uzavření dne", Rok = 2027 };
        db.Serie.Add(rocnik);
        await db.SaveChangesAsync();

        var jarni = new Zavod
        {
            SerieId = rocnik.Id, Slug = "jarni", Nazev = "Jarní",
            Datum = new DateOnly(2027, 5, 15), Stav = StavZavodu.Vypsany, Poradi = 1,
        };
        var letni = new Zavod
        {
            SerieId = rocnik.Id, Slug = "letni", Nazev = "Letní",
            Datum = new DateOnly(2027, 6, 12), Stav = StavZavodu.Vypsany, Poradi = 2,
        };
        db.Zavody.AddRange(jarni, letni);
        await db.SaveChangesAsync();

        var uzivatel = await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
            TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);

        var ted = DateTimeOffset.UtcNow;
        var okno = new OknoRegaty
        {
            ZavodId = jarni.Id, Den = 1, OtevrenoV = ted.AddHours(-1),
            OtevrelId = uzivatel.Id, TvrdyKonec = ted.AddHours(8),
        };
        db.Okna.Add(okno);
        await db.SaveChangesAsync();

        var opravneni = sp.GetRequiredService<OpravneniSprava>();
        switch (kdo)
        {
            case "poradatel":
                await opravneni.UdelAsync(rocnik.Id, jarni.Id, email, Role.Organizator, default);
                break;
            case "poradatel-jine":
                await opravneni.UdelAsync(rocnik.Id, letni.Id, email, Role.Organizator, default);
                break;
            case "rozhodci":
                await opravneni.UdelAsync(rocnik.Id, null, email, Role.Rozhodci, default);
                break;
        }

        return (serie, subjekt, email, okno.Id);
    }

    [Theory]
    [InlineData("poradatel", HttpStatusCode.OK)]
    [InlineData("rozhodci", HttpStatusCode.Forbidden)]
    [InlineData("poradatel-jine", HttpStatusCode.Forbidden)]
    public async Task Den_uzavre_jen_poradatel_regaty(string kdo, HttpStatusCode cekam)
    {
        var (serie, subjekt, email, oknoId) = await RocnikAsync(kdo);

        var odpoved = await fixture.KlientJako(subjekt, email: email).PostAsync(
            $"/sprava/serie/{serie}/zastavky/jarni/okna/uzavrit", content: null);
        Assert.Equal(cekam, odpoved.StatusCode);

        // Odmítnutí nesmí okno zavřít ani napůl: telefony dál zaznamenávají.
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var zavreno = await db.Okna.Where(o => o.Id == oknoId).Select(o => o.ZavrenoV).SingleAsync();
        Assert.Equal(cekam == HttpStatusCode.OK, zavreno is not null);
    }
}
