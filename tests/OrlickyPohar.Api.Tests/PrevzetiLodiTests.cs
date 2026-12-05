using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Převzetí lodi, která už v poháru jela (`PrevzetiLodi.cs`), proti
/// reálnému PostgreSQL. Hlídá, že samotná žádost k lodi nic nedá, že
/// o ní rozhoduje správa ročníku a že loď s majitelem s účtem se takhle
/// nepřebírá.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PrevzetiLodiTests(PostgresFixture fixture)
{
    private static readonly JsonSerializerOptions Json =
        new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    /// <summary>Loňský ročník se známou lodí a letošní ročník bez ní.</summary>
    private async Task<(string Letos, string Lod)> RocnikyAsync()
    {
        var zaklad = $"prevzeti-{Guid.NewGuid():N}"[..22];
        var lod = $"Loňská {zaklad}";
        var klient = fixture.CreateClient();
        klient.DefaultRequestHeaders.Add("X-Import-Token", PostgresFixture.Token);
        foreach (var (slug, sLodi) in new[] { ($"{zaklad}-l", true), ($"{zaklad}-t", false) })
        {
            var odpoved = await klient.PostAsJsonAsync("/import/serie", new SerieVstup(
                Slug: slug, Nazev: $"Pohár {slug}", Rok: 2027,
                Kategorie: [new("Race", 1), new("Nad7m", 2)],
                // Příjmení se základem slugu: import páruje osoby jménem napříč
                // ročníky a testy by si jinak sdílely jednoho Jana Nováka.
                Osoby: sLodi ? [new("novak", "Jan", $"Novák {zaklad}")] : [],
                Lode: sLodi ? [new("a", lod, null, null, "novak")] : [],
                Prihlasky: sLodi ? [new("a", "Race")] : [],
                Zavody: []), Json);
            Assert.True(odpoved.StatusCode == HttpStatusCode.OK, await odpoved.Content.ReadAsStringAsync());
        }
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Serie.Where(s => s.Slug.StartsWith(zaklad))
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.Publikovano, true));
        return ($"{zaklad}-t", lod);
    }

    private async Task<(HttpClient Klient, Guid Id)> UcetAsync()
    {
        var subjekt = $"kapitan-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, "Jan Novák", $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var id = await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync();
        return (klient, id);
    }

    private static PrevzetiLodiVstup Vstup(string lod) => new("Jan", "Novák", null, lod, "Nad7m", "Kormidluju ji od 2019");

    private async Task<string?> RozhodniAsync(string serie, string lod, bool prijmout)
    {
        var (_, rozhodci) = await UcetAsync();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var lodId = await db.Lode.Where(l => l.Nazev == lod).Select(l => l.Id).SingleAsync();
        return await PrevzetiLodi.RozhodniAsync(db, DateTimeOffset.UtcNow, lodId, prijmout, rozhodci, default);
    }

    [Fact]
    public async Task Zadost_prihlasi_lod_do_rocniku_ale_lod_neda_dokud_rozhodci_neprijme()
    {
        var (letos, lod) = await RocnikyAsync();
        var (klient, ja) = await UcetAsync();

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);
        var dto = await odpoved.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json);
        Assert.Equal(StavPrihlasky.Ceka, dto!.Stav);
        Assert.Equal("Nad7m", dto.Kategorie);

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var l = await db.Lode.Include(x => x.Majitel).SingleAsync(x => x.Nazev == lod);
            Assert.Null(l.Majitel!.UserId);
            Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == l.Id && v.UzivatelId == ja));
            // Do fronty nároků kapitána převzetí nepatří — rozhoduje správa.
            Assert.Empty(await scope.ServiceProvider.GetRequiredService<NarokySprava>().CekajiciAsync(l.Id, default));
            // Správa žádost vidí u přihlášky, s poznámkou.
            var serieId = await db.Serie.Where(s => s.Slug == letos).Select(s => s.Id).SingleAsync();
            var radek = (await scope.ServiceProvider.GetRequiredService<PrihlaskyRocnikuSprava>()
                .SeznamAsync(serieId, PrihlaskyRocniku.Kdo.Rozhodci, default)).Lode.Single();
            Assert.Equal("Kormidluju ji od 2019", radek.Prevzeti!.Poznamka);
            Assert.StartsWith("Jan Novák", radek.Majitel);
        }

        Assert.Equal(PrevzetiLodi.UzZadas,
            (await (await klient.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json))
                .Content.ReadFromJsonAsync<RegistraceLodi.ChybaRegistraceDto>(Json))!.Error);

        Assert.Null(await RozhodniAsync(letos, lod, prijmout: true));

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var l = await db.Lode.Include(x => x.Majitel).SingleAsync(x => x.Nazev == lod);
            Assert.Equal(ja, l.Majitel!.UserId);
            var vazba = await db.VazbyKLodim.SingleAsync(v => v.LodId == l.Id && v.UzivatelId == ja);
            Assert.Equal(RoleKLodi.Majitel, vazba.Role);
            Assert.Equal(PuvodVazby.Narok, vazba.Puvod);
        }

        // Druhý zájemce už narazí na majitele s účtem.
        var (druhy, _) = await UcetAsync();
        Assert.Equal(PrevzetiLodi.UzMaUcet,
            (await (await druhy.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json))
                .Content.ReadFromJsonAsync<RegistraceLodi.ChybaRegistraceDto>(Json))!.Error);
    }

    [Fact]
    public async Task Zamitnute_prevzeti_lod_neda_a_nejde_zadat_znovu()
    {
        var (letos, lod) = await RocnikyAsync();
        var (klient, ja) = await UcetAsync();
        Assert.Equal(HttpStatusCode.Created,
            (await klient.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json)).StatusCode);

        Assert.Null(await RozhodniAsync(letos, lod, prijmout: false));

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var l = await db.Lode.Include(x => x.Majitel).SingleAsync(x => x.Nazev == lod);
            Assert.Null(l.Majitel!.UserId);
            Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == l.Id && v.UzivatelId == ja));
        }
        Assert.Equal(PrevzetiLodi.Zamitnuto,
            (await (await klient.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json))
                .Content.ReadFromJsonAsync<RegistraceLodi.ChybaRegistraceDto>(Json))!.Error);
    }

    [Fact]
    public async Task Rozhodnout_smi_jen_sprava_rocniku()
    {
        var (letos, lod) = await RocnikyAsync();
        var (klient, _) = await UcetAsync();
        var dto = await (await klient.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json))
            .Content.ReadFromJsonAsync<RegistraceLodiDto>(Json);

        // Žadatel sám sobě loď předat nesmí.
        var odpoved = await klient.PostAsJsonAsync(
            $"/sprava/serie/{letos}/prihlasky/{dto!.Prihlaska}/prevzeti", new RozhodnutiPrevzetiVstup(true), Json);
        Assert.Equal(HttpStatusCode.Forbidden, odpoved.StatusCode);
    }

    /// <summary>
    /// Obnova v novém ročníku (`ObnovaPrihlasky.cs`): loď z loňska jde
    /// přihlásit klepnutím s loňskou kategorií, ale <b>čeká na schválení</b>
    /// (Filip, 5. 12. 2026) — bez něj se do nového ročníku nedostane.
    /// </summary>
    [Fact]
    public async Task Obnova_v_novem_rocniku_ceka_na_schvaleni()
    {
        var (letos, lod) = await RocnikyAsync();
        var (klient, ja) = await UcetAsync();
        int lodId;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var l = await db.Lode.SingleAsync(x => x.Nazev == lod);
            lodId = l.Id;
            await db.Osoby.Where(o => o.Id == l.MajitelId).ExecuteUpdateAsync(s => s.SetProperty(o => o.UserId, ja));
        }

        var nabidka = await klient.GetFromJsonAsync<List<LodKObnoveDto>>($"/ja/serie/{letos}/obnova", Json);
        var moje = Assert.Single(nabidka!);
        Assert.Equal((lodId, "Race"), (moje.LodId, moje.Kategorie));

        var odpoved = await klient.PostAsJsonAsync($"/ja/serie/{letos}/obnova", new ObnovaPrihlaskyVstup(lodId), Json);
        Assert.Equal(HttpStatusCode.Created, odpoved.StatusCode);
        var dto = await odpoved.Content.ReadFromJsonAsync<RegistraceLodiDto>(Json);
        Assert.Equal((StavPrihlasky.Ceka, "Race"), (dto!.Stav, dto.Kategorie));

        Assert.Empty((await klient.GetFromJsonAsync<List<LodKObnoveDto>>($"/ja/serie/{letos}/obnova", Json))!);

        // Cizí účet loď obnovit nesmí.
        var (cizi, _) = await UcetAsync();
        var (letos2, lod2) = await RocnikyAsync();
        int lod2Id;
        await using (var scope = fixture.Services.CreateAsyncScope())
            lod2Id = await scope.ServiceProvider.GetRequiredService<AppDbContext>()
                .Lode.Where(x => x.Nazev == lod2).Select(x => x.Id).SingleAsync();
        Assert.Equal(HttpStatusCode.BadRequest,
            (await cizi.PostAsJsonAsync($"/ja/serie/{letos2}/obnova", new ObnovaPrihlaskyVstup(lod2Id), Json)).StatusCode);
    }
}
