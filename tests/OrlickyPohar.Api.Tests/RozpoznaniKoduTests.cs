using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Jeden vstup pro všechny druhy kódu</b> (ZAVER rozcestníku appky, B-2).
/// Kód k účtu se pozná podle délky; krátká pozvánka k lodi a kód do posádky
/// mají stejný tvar, takže rozhodne vyhledání — přes limit pokusů a bez
/// spotřeby.
/// </summary>
public class RozpoznaniKoduTvarTests
{
    [Theory]
    [InlineData("JKM6 2Q7P", RozpoznaniKodu.Ucet)]
    [InlineData("jkm6-2q7p", RozpoznaniKodu.Ucet)]
    [InlineData("pXk3W9vQ0aZt7LmN2sR5yB8cD1eF4gH6jK9uV3wX0yZ", RozpoznaniKodu.Pozvanka)]
    [InlineData("ABC234", null)]
    [InlineData("ABC", null)]
    public void Druh_podle_tvaru(string kod, string? druh)
    {
        Assert.Equal(druh, RozpoznaniKodu.PodleTvaru(kod));
    }
}

[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class RozpoznaniKoduTests(PostgresFixture fixture)
{
    private async Task<(string Pozvanka, string Posadka, int PozvankaId)> KodyAsync()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();

        var u = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Kapitán" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = "Rozpoznání" };
        db.Uzivatele.Add(u);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();
        var lod = new Lod { Nazev = $"KOD {Guid.NewGuid():N}"[..20], MajitelId = osoba.Id };
        db.Lode.Add(lod);
        await db.SaveChangesAsync();

        var pozvanka = await sp.GetRequiredService<KliceSprava>().PozviAsync(lod.Id, u.Id, "Tonda", default);
        var posadka = await sp.GetRequiredService<KodySprava>().VystavAsync(lod.Id, u.Id, default);
        return (pozvanka.KratkyKod, posadka.Kod, pozvanka.Id);
    }

    /// <summary>Klient s vlastní adresou, aby si testy nesdílely limit pokusů.</summary>
    private HttpClient Klient()
    {
        var k = fixture.CreateClient();
        k.DefaultRequestHeaders.Add("CF-Connecting-IP", $"10.9.{Random.Shared.Next(256)}.{Random.Shared.Next(256)}");
        return k;
    }

    private static async Task<(HttpStatusCode Stav, JsonElement Telo)> Rozpoznej(HttpClient k, string kod)
    {
        var odpoved = await k.PostAsJsonAsync("/klice/rozpoznat", new { kod });
        return (odpoved.StatusCode, await odpoved.Content.ReadFromJsonAsync<JsonElement>());
    }

    [Fact]
    public async Task Pozna_pozvanku_kod_do_posadky_i_kod_k_uctu()
    {
        var (pozvanka, posadka, pozvankaId) = await KodyAsync();
        var k = Klient();

        var (s1, t1) = await Rozpoznej(k, pozvanka.ToLowerInvariant());
        Assert.Equal(HttpStatusCode.OK, s1);
        Assert.Equal(RozpoznaniKodu.Pozvanka, t1.GetProperty("druh").GetString());

        var (s2, t2) = await Rozpoznej(k, posadka[..3] + " " + posadka[3..]);
        Assert.Equal(HttpStatusCode.OK, s2);
        Assert.Equal(RozpoznaniKodu.Posadka, t2.GetProperty("druh").GetString());

        // Osm znaků se nehledá: o kódu k účtu rozhodne napojení.
        var (s3, t3) = await Rozpoznej(k, "JKM6 2Q7P");
        Assert.Equal(HttpStatusCode.OK, s3);
        Assert.Equal(RozpoznaniKodu.Ucet, t3.GetProperty("druh").GetString());

        // Rozpoznání pozvánku nespotřebuje.
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Null(await db.Pozvanky.Where(p => p.Id == pozvankaId).Select(p => p.UplatnenaV).SingleAsync());
    }

    [Fact]
    public async Task Neznamy_kod_vrati_neplatna()
    {
        var (stav, telo) = await Rozpoznej(Klient(), "ZZZZZZ");

        Assert.Equal(HttpStatusCode.BadRequest, stav);
        Assert.Equal(DuvodPozvanky.Neplatna, telo.GetProperty("duvod").GetString());
    }

    /// <summary>
    /// Vyhledání jde přes limit krátkého kódu — jinak by se tudy daly hádat
    /// pozvánky i kódy do posádky mimo něj.
    /// </summary>
    [Fact]
    public async Task Hadani_zastavi_limit_pokusu()
    {
        var k = Klient();
        for (var i = 0; i < LimitKratkehoKodu.NejvicZIp; i++) await Rozpoznej(k, "ZZZZZZ");

        var (stav, telo) = await Rozpoznej(k, "ZZZZZZ");

        Assert.Equal(HttpStatusCode.TooManyRequests, stav);
        Assert.Equal(DuvodPozvanky.Limit, telo.GetProperty("duvod").GetString());
    }
}
