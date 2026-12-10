using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Sprava;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Regatu ruší pořadatel, rozhodčí i správce</b> (Filip, 10. 12. 2026,
/// závěr konzilia nad navigací ročníku, oddíl <i>Rozhodl Filip</i>, bod 1).
/// <para>
/// Přes HTTP, protože pravidlo stojí ve dvou místech endpointu: v zápisu
/// stavu a v nabídce <c>mozneStavy</c>, podle které web tlačítko ukáže.
/// Kdyby se rozešla, pořadatel by tlačítko viděl a dostal 403, nebo by
/// smět a neměl kudy. Pořadatel jiné regaty téhož ročníku zrušit nesmí.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ZruseniRegatySpravaTests(PostgresFixture fixture)
{
    /// <summary>Ročník se dvěma regatami a účet s jednou rolí. Slug je v každém běhu jiný.</summary>
    private async Task<(string Serie, string Subjekt, string Email)> RocnikAsync(
        string kdo, StavZavodu stavJarni)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var subjekt = $"zruseni-{kdo}-{znacka}";
        var email = $"{subjekt}@priklad.cz";
        var serie = $"zruseni-{znacka}";

        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var rocnik = new Serie { Slug = serie, Nazev = "Zrušení", Rok = 2027 };
        db.Serie.Add(rocnik);
        await db.SaveChangesAsync();

        var jarni = new Zavod
        {
            SerieId = rocnik.Id, Slug = "jarni", Nazev = "Jarní",
            Datum = new DateOnly(2027, 5, 15), Stav = stavJarni, Poradi = 1,
        };
        var letni = new Zavod
        {
            SerieId = rocnik.Id, Slug = "letni", Nazev = "Letní",
            Datum = new DateOnly(2027, 6, 12), Stav = StavZavodu.Vypsany, Poradi = 2,
        };
        db.Zavody.AddRange(jarni, letni);
        await db.SaveChangesAsync();

        await sp.GetRequiredService<Uzivatele>().NajdiNeboZalozAsync(
            TestoveTokeny.Vydavatel, subjekt, $"Účet {subjekt}", email, TimeProvider.System, default);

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
            case "spravce":
                await opravneni.UdelAsync(rocnik.Id, null, email, Role.Spravce, default);
                break;
        }

        return (serie, subjekt, email);
    }

    private async Task<StavZavodu> StavJarniAsync(string serie)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var serieId = await db.Serie.Where(s => s.Slug == serie).Select(s => s.Id).SingleAsync();
        return await db.Zavody
            .Where(z => z.SerieId == serieId && z.Slug == "jarni")
            .Select(z => z.Stav).SingleAsync();
    }

    [Theory]
    [InlineData("poradatel", HttpStatusCode.OK)]
    [InlineData("rozhodci", HttpStatusCode.OK)]
    [InlineData("spravce", HttpStatusCode.OK)]
    [InlineData("poradatel-jine", HttpStatusCode.Forbidden)]
    public async Task Zrusit_smi_poradatel_te_regaty_rozhodci_i_spravce(string kdo, HttpStatusCode cekam)
    {
        var (serie, subjekt, email) = await RocnikAsync(kdo, StavZavodu.Vypsany);
        var klient = fixture.KlientJako(subjekt, email: email);

        // Nabídka: kdo smí, má zrušení v `mozneStavy` řádku. Pořadatel cizí
        // regaty ho tam mít nesmí, ať už řádek vidí, nebo ne.
        var prehled = await klient.GetFromJsonAsync<JsonElement>($"/sprava/serie/{serie}/zastavky");
        var nabizi = prehled.GetProperty("zastavky").EnumerateArray()
            .Where(z => z.GetProperty("slug").GetString() == "jarni")
            .Any(z => z.GetProperty("mozneStavy").EnumerateArray().Any(s => s.GetString() == "Zruseny"));
        Assert.Equal(cekam == HttpStatusCode.OK, nabizi);

        var odpoved = await klient.PostAsJsonAsync(
            $"/sprava/serie/{serie}/zastavky/jarni/stav", new { stav = "Zruseny" });
        Assert.Equal(cekam, odpoved.StatusCode);

        Assert.Equal(
            cekam == HttpStatusCode.OK ? StavZavodu.Zruseny : StavZavodu.Vypsany,
            await StavJarniAsync(serie));
    }

    [Fact]
    public async Task Poradatel_zrusenou_regatu_do_planu_nevrati()
    {
        // Výjimka platí jen pro zrušení. Obnovený termín potvrzuje rozhodčí
        // znovu (`Kalendar.ProcNejde`, třetí pravidlo), takže návrat do plánu
        // pořadateli zůstává zavřený.
        var (serie, subjekt, email) = await RocnikAsync("poradatel", StavZavodu.Zruseny);

        var odpoved = await fixture.KlientJako(subjekt, email: email).PostAsJsonAsync(
            $"/sprava/serie/{serie}/zastavky/jarni/stav", new { stav = "Planovany" });

        Assert.Equal(HttpStatusCode.Forbidden, odpoved.StatusCode);
        Assert.Equal(StavZavodu.Zruseny, await StavJarniAsync(serie));
    }
}
