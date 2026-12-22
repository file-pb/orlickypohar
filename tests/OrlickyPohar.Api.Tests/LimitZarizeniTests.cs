using System.Net;
using System.Net.Http.Json;
using OrlickyPohar.Api.Features.Upozorneni;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <c>PUT /zarizeni</c> je bez přihlášení, takže jediná brzda proti zaplavení
/// falešnými tokeny je limit na adresu (22. 12. 2026). Proti reálnému
/// PostgreSQL, protože pokusy se počítají v databázi.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class LimitZarizeniTests(PostgresFixture fixture)
{
    private static string NovaIp() => $"203.0.113.{Random.Shared.Next(1, 255)}-{Guid.NewGuid():N}"[..40];

    private HttpClient Klient(string ip)
    {
        var k = fixture.CreateClient();
        k.DefaultRequestHeaders.Add("CF-Connecting-IP", ip);
        return k;
    }

    private static object Zarizeni() => new
    {
        token = $"ExponentPushToken[{Guid.NewGuid():N}]",
        platforma = "Android",
        odbery = Array.Empty<string>(),
    };

    [Fact]
    public async Task Jedna_adresa_po_stropu_dostane_429_a_jina_projde()
    {
        using var zaplava = Klient(NovaIp());
        for (var i = 0; i < LimitZarizeni.NejvicZIp; i++)
            Assert.Equal(HttpStatusCode.NoContent,
                (await zaplava.PutAsJsonAsync("/zarizeni", Zarizeni())).StatusCode);

        Assert.Equal(HttpStatusCode.TooManyRequests,
            (await zaplava.PutAsJsonAsync("/zarizeni", Zarizeni())).StatusCode);

        using var jiny = Klient(NovaIp());
        Assert.Equal(HttpStatusCode.NoContent,
            (await jiny.PutAsJsonAsync("/zarizeni", Zarizeni())).StatusCode);
    }
}
