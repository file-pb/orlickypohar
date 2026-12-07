using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Import;
using OrlickyPohar.Api.Features.Klice;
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

        // Druhý zájemce o převzetí požádat smí i u majitele s účtem
        // (ZAVER bod 4: bez souhlasu a bez lhůty prodávajícího).
        var (druhy, _) = await UcetAsync();
        Assert.Equal(HttpStatusCode.Created,
            (await druhy.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json)).StatusCode);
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

    /// <summary>Udělí účtu roli rozhodčího ročníku a vrátí jeho klienta.</summary>
    private async Task<(HttpClient Klient, Guid Id)> RozhodciAsync(string serie)
    {
        var (klient, id) = await UcetAsync();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var serieId = await db.Serie.Where(s => s.Slug == serie).Select(s => s.Id).SingleAsync();
        db.Opravneni.Add(new Opravneni
        {
            UzivatelId = id, Role = Role.Rozhodci, SerieId = serieId, UdelenoV = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync();
        return (klient, id);
    }

    [Fact]
    public async Task Predani_lodi_s_majitelem_s_uctem_zrusi_stare_vazby_a_klice_a_jde_vratit()
    {
        var (letos, lod) = await RocnikyAsync();
        var (prvni, ja) = await UcetAsync();
        Assert.Equal(HttpStatusCode.Created,
            (await prvni.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json)).StatusCode);
        Assert.Null(await RozhodniAsync(letos, lod, prijmout: true));

        // Dosavadní majitel má kapitána, vydal klíč a pozvánku; kapitán taky klíč.
        var (_, kapitan) = await UcetAsync();
        int lodId, mojeOsoba;
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var l = await db.Lode.SingleAsync(x => x.Nazev == lod);
            (lodId, mojeOsoba) = (l.Id, l.MajitelId);
            var ted = DateTimeOffset.UtcNow;
            db.VazbyKLodim.Add(new VazbaKLodi
            {
                LodId = lodId, UzivatelId = kapitan, Role = RoleKLodi.Kapitan, Puvod = PuvodVazby.Kod, VzniklaV = ted,
            });
            db.Klice.Add(new KlicLodi { LodId = lodId, Otisk = $"a-{Guid.NewGuid():N}", VydalUcetId = ja, VydanV = ted });
            db.Klice.Add(new KlicLodi { LodId = lodId, Otisk = $"b-{Guid.NewGuid():N}", VydalUcetId = kapitan, VydanV = ted });
            db.Pozvanky.Add(new PozvankaKlice
            {
                LodId = lodId, Otisk = $"c-{Guid.NewGuid():N}", VydalUcetId = ja, VydanaV = ted, PlatiDo = ted.AddDays(1),
            });
            await db.SaveChangesAsync();
        }

        var (kupec, novy) = await UcetAsync();
        Assert.Equal(HttpStatusCode.Created,
            (await kupec.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json)).StatusCode);
        var (_, rozhodl) = await UcetAsync();

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            // Pořadatel loď s majitelem s účtem nepředá (ZAVER bod 5).
            Assert.Equal(PrevzetiLodi.JenRozhodci, await PrevzetiLodi.RozhodniAsync(
                db, DateTimeOffset.UtcNow, lodId, true, rozhodl, default, PrihlaskyRocniku.Kdo.Poradatel));
        }
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Null(await PrevzetiLodi.RozhodniAsync(db, DateTimeOffset.UtcNow, lodId, true, rozhodl, default));
        }

        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var l = await db.Lode.Include(x => x.Majitel).SingleAsync(x => x.Id == lodId);
            Assert.Equal(novy, l.Majitel!.UserId);
            Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == lodId && (v.UzivatelId == ja || v.UzivatelId == kapitan)));
            Assert.Equal(RoleKLodi.Majitel, (await db.VazbyKLodim.SingleAsync(v => v.LodId == lodId && v.UzivatelId == novy)).Role);
            Assert.All(await db.Klice.Where(k => k.LodId == lodId).ToListAsync(), k => Assert.NotNull(k.OdebranV));
            Assert.False((await db.Pozvanky.SingleAsync(z => z.LodId == lodId)).Uplatnitelna(DateTimeOffset.UtcNow));
            var narok = await db.Naroky.Where(n => n.LodId == lodId && n.UzivatelId == novy).SingleAsync();
            Assert.Equal(mojeOsoba, narok.PredchoziMajitelId);
        }

        // Dosavadní majitel v Mých lodích vidí, kam loď odešla.
        var pohar = (await prvni.GetFromJsonAsync<MujPoharDto>("/ja/pohar", Json))!;
        Assert.Equal(lod, Assert.Single(pohar.Predane!).Lod);

        // Rozhodčí předání vrátí: loď je zase dosavadního majitele, klíče zůstanou zrušené.
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Null(await PrevzetiLodi.VratAsync(db, DateTimeOffset.UtcNow, lodId, rozhodl, default));
        }
        await using (var scope = fixture.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Equal(mojeOsoba, (await db.Lode.SingleAsync(x => x.Id == lodId)).MajitelId);
            Assert.False(await db.VazbyKLodim.AnyAsync(v => v.LodId == lodId && v.UzivatelId == novy));
            Assert.Equal(RoleKLodi.Majitel, (await db.VazbyKLodim.SingleAsync(v => v.LodId == lodId && v.UzivatelId == ja)).Role);
            Assert.All(await db.Klice.Where(k => k.LodId == lodId).ToListAsync(), k => Assert.NotNull(k.OdebranV));
            Assert.Equal(PrevzetiLodi.NeniCoVratit, await PrevzetiLodi.VratAsync(db, DateTimeOffset.UtcNow, lodId, rozhodl, default));
        }
        pohar = (await prvni.GetFromJsonAsync<MujPoharDto>("/ja/pohar", Json))!;
        Assert.Empty(pohar.Predane!);
    }

    [Fact]
    public async Task Predat_a_schvalit_je_jeden_ukon_a_zamitnuti_zamitne_i_prihlasku()
    {
        var (letos, lod) = await RocnikyAsync();
        var (rozhodci, _) = await RozhodciAsync(letos);

        var (zadatel, _) = await UcetAsync();
        var dto = (await (await zadatel.PostAsJsonAsync($"/ja/serie/{letos}/prevzeti", Vstup(lod), Json))
            .Content.ReadFromJsonAsync<RegistraceLodiDto>(Json))!;

        // Zamítnutí zamítne i přihlášku, kterou žádost založila.
        var odpoved = await rozhodci.PostAsJsonAsync(
            $"/sprava/serie/{letos}/prihlasky/{dto.Prihlaska}/prevzeti", new RozhodnutiPrevzetiVstup(false), Json);
        Assert.True(odpoved.IsSuccessStatusCode, await odpoved.Content.ReadAsStringAsync());
        var radek = (await odpoved.Content.ReadFromJsonAsync<PrihlaskaRocnikuDto>(Json))!;
        Assert.Equal(StavPrihlasky.Odmitnuta, radek.Stav);
        Assert.Null(radek.Prevzeti);

        // Jiný ročník, jiná loď: předat a schválit jedním klepnutím, s kategorií.
        var (letos2, lod2) = await RocnikyAsync();
        var (rozhodci2, _) = await RozhodciAsync(letos2);
        var (kupec, _) = await UcetAsync();
        var dto2 = (await (await kupec.PostAsJsonAsync($"/ja/serie/{letos2}/prevzeti", Vstup(lod2), Json))
            .Content.ReadFromJsonAsync<RegistraceLodiDto>(Json))!;
        odpoved = await rozhodci2.PostAsJsonAsync(
            $"/sprava/serie/{letos2}/prihlasky/{dto2.Prihlaska}/prevzeti",
            new RozhodnutiPrevzetiVstup(true, Schvalit: true, Kategorie: "Race"), Json);
        Assert.True(odpoved.IsSuccessStatusCode, await odpoved.Content.ReadAsStringAsync());
        radek = (await odpoved.Content.ReadFromJsonAsync<PrihlaskaRocnikuDto>(Json))!;
        Assert.Equal(StavPrihlasky.Schvalena, radek.Stav);
        Assert.Equal("Race", radek.Kategorie);
        Assert.NotNull(radek.Predani);
        Assert.Equal("Jan Novák", radek.Predani!.Komu);
    }
}
