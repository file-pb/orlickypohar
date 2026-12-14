using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>Stav účasti pro posádku bez účtu (API-5): bez důvodu, vrácená čeká.</summary>
public class NejblizsiRegataCisteTests
{
    [Theory]
    [InlineData(StavUcasti.Prihlasena, StavLodiNaRegate.Jede)]
    [InlineData(StavUcasti.Potvrzena, StavLodiNaRegate.Jede)]
    [InlineData(StavUcasti.Pozadavek, StavLodiNaRegate.CekaNaRozhodciho)]
    [InlineData(StavUcasti.KDoplneni, StavLodiNaRegate.CekaNaRozhodciho)]
    [InlineData(StavUcasti.Zrusena, StavLodiNaRegate.Neprihlasena)]
    [InlineData(null, StavLodiNaRegate.Neprihlasena)]
    public void Stav_pro_posadku(StavUcasti? ucast, StavLodiNaRegate cekam) =>
        Assert.Equal(cekam, ZavodnikSprava.ProPosadku(ucast));
}

/// <summary>
/// <b>Nejbližší regata lodi</b> (API-5, 14. 12. 2026) přes HTTP s klíčem
/// lodi: nejbližší veřejná nezrušená regata ročníku, kde loď má přihlášku,
/// a klíč na regatu vidí jen tu svou.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class NejblizsiRegataTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private sealed record Pole(string Klic, int LodId, int Blizka, int Dalsi, string Serie);

    private async Task<T> VeScope<T>(Func<AppDbContext, IServiceProvider, Task<T>> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        return await co(scope.ServiceProvider.GetRequiredService<AppDbContext>(), scope.ServiceProvider);
    }

    /// <summary>
    /// Loď s přihláškou do ročníku a třemi regatami: zrušená (nejdřív),
    /// bližší (účast podle <paramref name="ucast"/>) a další (bez účasti).
    /// </summary>
    private Task<Pole> PoleAsync(StavUcasti? ucast, bool verejna = true) => VeScope(async (db, _) =>
    {
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var dnes = DateOnly.FromDateTime(DateTime.UtcNow);
        var kapitan = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Kapitán" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = $"N{znacka}" };
        db.Uzivatele.Add(kapitan);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();
        var lod = new Lod { Nazev = $"BLÍZKÁ {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        var serie = new Serie { Slug = $"nejblizsi-{znacka}", Nazev = "Nejbližší", Rok = dnes.Year, Publikovano = true };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();
        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var vcera = new Zavod { SerieId = serie.Id, Slug = "vcera", Nazev = "Včera", Datum = dnes.AddDays(-1), Publikovano = true };
        var zrusena = new Zavod
        {
            SerieId = serie.Id, Slug = "zrusena", Nazev = "Zrušená", Datum = dnes.AddDays(2),
            Publikovano = true, Stav = StavZavodu.Zruseny,
        };
        var blizka = new Zavod { SerieId = serie.Id, Slug = "blizka", Nazev = "Bližší", Datum = dnes.AddDays(5), Publikovano = verejna };
        var dalsi = new Zavod { SerieId = serie.Id, Slug = "dalsi", Nazev = "Další", Datum = dnes.AddDays(20), Publikovano = true };
        db.Zavody.AddRange(vcera, zrusena, blizka, dalsi);
        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, Kategorie = kategorie, Stav = StavPrihlasky.Schvalena };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        db.Ucasti.Add(new Ucast { ZavodId = vcera.Id, PrihlaskaId = prihlaska.Id });
        if (ucast is { } stav) db.Ucasti.Add(new Ucast { ZavodId = blizka.Id, PrihlaskaId = prihlaska.Id, Stav = stav });
        await db.SaveChangesAsync();

        var klice = new KliceSprava(db, TimeProvider.System);
        var pozvanka = await klice.PozviAsync(lod.Id, kapitan.Id, "Tonda", default);
        var klic = (await klice.UplatniAsync(pozvanka.Kod, default))!.Klic;
        return new Pole(klic, lod.Id, blizka.Id, dalsi.Id, serie.Slug);
    });

    private async Task<HttpResponseMessage> PtejSeAsync(string klic)
    {
        var c = fixture.CreateClient();
        c.DefaultRequestHeaders.Add(KliceSprava.Hlavicka, klic);
        return await c.GetAsync("/lod/nejblizsi");
    }

    [Theory]
    [InlineData(StavUcasti.Potvrzena, StavLodiNaRegate.Jede)]
    [InlineData(StavUcasti.KDoplneni, StavLodiNaRegate.CekaNaRozhodciho)]
    [InlineData(null, StavLodiNaRegate.Neprihlasena)]
    public async Task Nejblizsi_preskoci_zrusenou_a_minulou(StavUcasti? ucast, StavLodiNaRegate cekam)
    {
        var pole = await PoleAsync(ucast);

        var odpoved = await PtejSeAsync(pole.Klic);
        Assert.Equal(HttpStatusCode.OK, odpoved.StatusCode);
        var regata = (await odpoved.Content.ReadFromJsonAsync<NejblizsiRegataDto>(Json))!;
        Assert.Equal("blizka", regata.Zavod);
        Assert.Equal(pole.Serie, regata.Serie);
        Assert.Equal(cekam, regata.StavLodi);

        // Důvod vrácení ani jména posádky se neposílají.
        var text = await odpoved.Content.ReadAsStringAsync();
        Assert.DoesNotContain("Tonda", text);
        Assert.DoesNotContain("duvod", text, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Neverejna_regata_se_preskoci()
    {
        var pole = await PoleAsync(StavUcasti.Potvrzena, verejna: false);
        var regata = await (await PtejSeAsync(pole.Klic)).Content.ReadFromJsonAsync<NejblizsiRegataDto>(Json);
        Assert.Equal("dalsi", regata!.Zavod);
    }

    [Fact]
    public async Task Bez_dalsi_regaty_204_a_neznamy_klic_401()
    {
        var pole = await PoleAsync(null);
        await VeScope(async (db, _) => await db.Zavody
            .Where(z => z.Id == pole.Blizka || z.Id == pole.Dalsi)
            .ExecuteUpdateAsync(u => u.SetProperty(z => z.Stav, StavZavodu.Zruseny)));

        Assert.Equal(HttpStatusCode.NoContent, (await PtejSeAsync(pole.Klic)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await PtejSeAsync("neexistuje")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await fixture.CreateClient().GetAsync("/lod/nejblizsi")).StatusCode);
    }

    [Fact]
    public async Task Klic_na_regatu_vidi_jen_svou()
    {
        var pole = await PoleAsync(StavUcasti.Potvrzena);
        var klic = await VeScope(async (db, _) =>
        {
            var dalsi = await db.Zavody.SingleAsync(z => z.Id == pole.Dalsi);
            db.Ucasti.Add(new Ucast
            {
                ZavodId = dalsi.Id,
                PrihlaskaId = await db.Prihlasky.Where(p => p.LodId == pole.LodId).Select(p => p.Id).SingleAsync(),
            });
            await db.SaveChangesAsync();
            var kapitan = await db.Uzivatele.Where(u => u.Zobrazovane == "Kapitán").Select(u => u.Id).FirstAsync();
            var klice = new KliceSprava(db, TimeProvider.System);
            var pozvanka = await klice.PozviAsync(pole.LodId, kapitan, "Host", default,
                new RegataProKlicDto(dalsi.Id, dalsi.Nazev, dalsi.Datum, dalsi.DatumKonce));
            return (await klice.UplatniAsync(pozvanka.Kod, default))!.Klic;
        });

        var regata = await (await PtejSeAsync(klic)).Content.ReadFromJsonAsync<NejblizsiRegataDto>(Json);
        Assert.Equal("dalsi", regata!.Zavod);
        Assert.Equal(StavLodiNaRegate.Jede, regata.StavLodi);
    }
}
