using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Přejmenování a změna plachty rozhodčím</b> (konzilium vstup kapitána,
/// ZAVER bod 11): běžící ročník nese nové jméno, minulé ročníky si nechají
/// jméno, pod kterým se jelo, a dvě lodě se nesloučí.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PrejmenovaniLodiTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private async Task PosliAsync(string slug, int rok, bool publikovano, params (string Klic, string Nazev)[] lode)
    {
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
            Slug: slug, Nazev: $"Pohár {slug}", Rok: rok,
            Kategorie: [new("Race", 1)],
            Osoby: [new("novak", "Jan", $"Novák {slug}")],
            Lode: [.. lode.Select(l => new LodVstup(l.Klic, l.Nazev, "CZE 7", null, "novak"))],
            Prihlasky: [.. lode.Select(l => new PrihlaskaVstup(l.Klic, "Race"))],
            Zavody: [], Publikovano: publikovano), Json);
        Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());
    }

    private async Task<HttpClient> RozhodciAsync(string serie)
    {
        var subjekt = $"rozhodci-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, "Miloš Rozhodčí", $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var id = await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync();
        var serieId = await db.Serie.Where(s => s.Slug == serie).Select(s => s.Id).SingleAsync();
        db.Opravneni.Add(new Opravneni
        {
            UzivatelId = id, Role = Role.Rozhodci, SerieId = serieId, UdelenoV = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync();
        return klient;
    }

    private async Task<int> PrihlaskaAsync(string serie, string lod)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.Prihlasky.Where(p => p.Serie!.Slug == serie && p.Lod!.Nazev == lod)
            .Select(p => p.Id).SingleAsync();
    }

    [Fact]
    public async Task Rozhodci_prejmenuje_lod_a_minuly_rocnik_zustane()
    {
        var zaklad = $"prejm-{Guid.NewGuid():N}"[..18];
        var (stare, nove, cizi) = ($"Stará {zaklad}", $"Nová {zaklad}", $"Cizí {zaklad}");
        await PosliAsync($"{zaklad}-l", 2020, true, ("a", stare));
        await PosliAsync($"{zaklad}-t", 9999, false, ("a", stare), ("b", cizi));
        var letos = $"{zaklad}-t";
        var rozhodci = await RozhodciAsync(letos);

        // Loňská přihláška jako z doby před bodem 9: nic zapsané. Jméno
        // tam musí zamrazit až přejmenování.
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Prihlasky.Where(p => p.Serie!.Slug == $"{zaklad}-l").ExecuteUpdateAsync(x => x
                .SetProperty(p => p.NazevLodi, (string?)null)
                .SetProperty(p => p.CisloPlachty, (string?)null)
                .SetProperty(p => p.MajitelJmeno, (string?)null));
        }
        var prihlaska = await PrihlaskaAsync(letos, stare);

        // Jméno jiné lodi neprojde: lodě se neslučují.
        var odpoved = await rozhodci.PutAsJsonAsync(
            $"/sprava/serie/{letos}/prihlasky/{prihlaska}/lod", new PrejmenovaniLodiVstup(cizi.ToUpper(), null), Json);
        Assert.Equal(HttpStatusCode.BadRequest, odpoved.StatusCode);

        odpoved = await rozhodci.PutAsJsonAsync(
            $"/sprava/serie/{letos}/prihlasky/{prihlaska}/lod", new PrejmenovaniLodiVstup($" {nove} ", "CZE 55"), Json);
        Assert.True(odpoved.IsSuccessStatusCode, await odpoved.Content.ReadAsStringAsync());
        var radek = (await odpoved.Content.ReadFromJsonAsync<PrihlaskaRocnikuDto>(Json))!;
        Assert.Equal(nove, radek.Lod);
        Assert.Equal("CZE 55", radek.CisloPlachty);
        Assert.Equal([stare], radek.Drive);

        // Loňský ročník dál uvádí loď pod jménem a plachtou, se kterými jela.
        var detail = (await fixture.CreateClient().GetFromJsonAsync<SerieDetailDto>($"/serie/{zaklad}-l", Json))!;
        var lon = Assert.Single(detail.Prihlasky);
        Assert.Equal(stare, lon.Lod);
        Assert.Equal("CZE 7", lon.CisloPlachty);
    }

    [Fact]
    public async Task Prejmenovat_smi_jen_rozhodci()
    {
        var zaklad = $"prejm-{Guid.NewGuid():N}"[..18];
        var lod = $"Loď {zaklad}";
        await PosliAsync(zaklad, 9999, false, ("a", lod));
        var prihlaska = await PrihlaskaAsync(zaklad, lod);

        // Přihlášený bez role na ročník nic nezmění.
        var cizi = fixture.KlientJako($"cizi-{Guid.NewGuid():N}", "Jan Cizí", "cizi@example.test");
        (await cizi.GetAsync("/ja")).EnsureSuccessStatusCode();
        var odpoved = await cizi.PutAsJsonAsync(
            $"/sprava/serie/{zaklad}/prihlasky/{prihlaska}/lod", new PrejmenovaniLodiVstup("Jiná", null), Json);
        Assert.False(odpoved.IsSuccessStatusCode);

        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.True(await db.Lode.AnyAsync(l => l.Nazev == lod));
    }
}
