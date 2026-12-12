using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Fotky;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Protest podaný posádkou z telefonu (Filip, 11. 12. 2026) proti reálnému
/// PostgreSQL. Hlídá se lhůta (ZPJ 60.3(b)), to, že telefon protestuje jen
/// za loď, za kterou na té regatě jede, a stažení do rozhodnutí.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PodaniProtestuTests(PostgresFixture fixture)
{
    private sealed record Svet(
        AppDbContext Db, PodaniProtestuSprava Sprava, KlicLodi Klic, KlicLodi CiziKlic,
        string Serie, string Zavod, int Moje, int Druha, int RozjizdkaId,
        KlicLodi DruhaKlic, KlicLodi TretiKlic, PametoveUloziste Uloziste);

    /// <summary>
    /// Regata se dvěma loděmi a klíčem k první; třetí loď má klíč, ale na
    /// regatě není. Rozjížďka 1 dojela před deseti minutami (lhůta běží),
    /// 2 před třemi hodinami (uplynula), 3 se jede.
    /// </summary>
    private async Task VeSveteAsync(Func<Svet, Task> co)
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var klice = new KliceSprava(db, TimeProvider.System);
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var ted = DateTimeOffset.UtcNow;

        var kapitan = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Kapitán" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = "Protestní" };
        db.Uzivatele.Add(kapitan);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var lode = new[] { "LUNA", "VLNA", "CIZÍ", "BÁRA" }
            .Select(n => new Lod { Nazev = $"{n} {znacka}", MajitelId = osoba.Id })
            .ToArray();
        db.Lode.AddRange(lode);
        await db.SaveChangesAsync();
        foreach (var l in lode)
            db.VazbyKLodim.Add(new VazbaKLodi
            {
                LodId = l.Id, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan,
                Puvod = PuvodVazby.Kod, VzniklaV = ted,
            });

        var serie = new Serie { Slug = $"protest-{znacka}", Nazev = "Protestní série", Rok = 2026 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();
        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"dnes-{znacka}", Nazev = "Dnešní regata",
            Datum = DateOnly.FromDateTime(ted.UtcDateTime),
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        // Na regatě jsou LUNA, VLNA a BÁRA; CIZÍ má klíč, ale na regatě není.
        var prihlasky = new[] { lode[0], lode[1], lode[3] }
            .Select(l => new Prihlaska { SerieId = serie.Id, LodId = l.Id, KategorieId = kategorie.Id })
            .ToArray();
        db.Prihlasky.AddRange(prihlasky);
        await db.SaveChangesAsync();
        var ucasti = prihlasky.Select(p => new Ucast { ZavodId = zavod.Id, PrihlaskaId = p.Id }).ToArray();
        db.Ucasti.AddRange(ucasti);

        var rozjizdky = new[]
        {
            new Rozjizdka { ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Dokoncena },
            new Rozjizdka { ZavodId = zavod.Id, Cislo = 2, Stav = StavRozjizdky.Dokoncena },
            new Rozjizdka { ZavodId = zavod.Id, Cislo = 3, Stav = StavRozjizdky.Probiha },
        };
        db.Rozjizdky.AddRange(rozjizdky);
        await db.SaveChangesAsync();

        void Dojely(Rozjizdka r, DateTimeOffset kdy)
        {
            for (var i = 0; i < ucasti.Length; i++)
                db.Vysledky.Add(new Vysledek
                {
                    RozjizdkaId = r.Id, UcastId = ucasti[i].Id, PoradiVCili = i + 1,
                    DojezdV = kdy.AddMinutes(i),
                });
        }
        Dojely(rozjizdky[0], ted.AddMinutes(-12));
        Dojely(rozjizdky[1], ted.AddHours(-3));
        await db.SaveChangesAsync();

        var pozvanka = await klice.PozviAsync(lode[0].Id, kapitan.Id, "Tonda", default);
        await klice.UplatniAsync(pozvanka.Kod, default);
        var cizi = await klice.PozviAsync(lode[2].Id, kapitan.Id, "Pepa", default);
        await klice.UplatniAsync(cizi.Kod, default);
        foreach (var l in new[] { lode[1], lode[3] })
            await klice.UplatniAsync((await klice.PozviAsync(l.Id, kapitan.Id, "Posádka", default)).Kod, default);

        var uloziste = new PametoveUloziste();
        await co(new Svet(
            db, new PodaniProtestuSprava(db, TimeProvider.System, uloziste),
            db.Klice.Single(k => k.LodId == lode[0].Id), db.Klice.Single(k => k.LodId == lode[2].Id),
            serie.Slug, zavod.Slug, prihlasky[0].Id, prihlasky[1].Id, rozjizdky[0].Id,
            db.Klice.Single(k => k.LodId == lode[1].Id), db.Klice.Single(k => k.LodId == lode[3].Id),
            uloziste));
    }

    [Fact]
    public Task Podani_v_lhute_projde_a_rozhodci_ho_vidi() => VeSveteAsync(async s =>
    {
        var v = await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha], "  ZPJ 10 u návětrné  "), default);

        Assert.Equal(OdmitnutiProtestu.Nic, v.Odmitnuti);
        Assert.Equal(s.Moje, v.Podani!.Protestujici.PrihlaskaId);
        Assert.Equal([s.Druha], v.Podani.Proti.Select(l => l.PrihlaskaId));
        Assert.Equal("ZPJ 10 u návětrné", v.Podani.Popis);

        var zavodId = await s.Db.Zavody.Where(z => z.Slug == s.Zavod).Select(z => z.Id).SingleAsync();
        var vidi = await s.Sprava.PodaniAsync(zavodId, default);
        Assert.Single(vidi);
        Assert.Equal(1, vidi[0].Rozjizdka);

        var ulozene = await s.Db.PodaniProtestu.AsNoTracking().SingleAsync(p => p.Id == v.Podani.Id);
        Assert.Equal(s.Klic.Id, ulozene.PodalKlicId);
    });

    /// <summary>Vytlačená loď žádá zproštění (ZPJ 43.1(a)) a komise to u podání vidí.</summary>
    [Fact]
    public Task Vytlacena_lod_zada_zprosteni() => VeSveteAsync(async s =>
    {
        var v = await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha], ZadaZprosteni: true), default);
        Assert.Equal(OdmitnutiProtestu.Nic, v.Odmitnuti);
        Assert.True(v.Podani!.ZadaZprosteni);

        var zavodId = await s.Db.Zavody.Where(z => z.Slug == s.Zavod).Select(z => z.Id).SingleAsync();
        Assert.True((await s.Sprava.PodaniAsync(zavodId, default)).Single().ZadaZprosteni);
    });

    [Fact]
    public Task Po_lhute_se_odmitne_konfliktem_s_vetou() => VeSveteAsync(async s =>
    {
        var v = await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(2, [s.Druha]), default);

        Assert.Equal(OdmitnutiProtestu.Stav, v.Odmitnuti);
        Assert.StartsWith("Protestní lhůta skončila v ", v.Chyba);
        Assert.False(await s.Db.PodaniProtestu.AnyAsync(p => p.ProtestujiciPrihlaskaId == s.Moje));
    });

    [Fact]
    public Task Nedojeta_rozjizdka_se_odmitne() => VeSveteAsync(async s =>
    {
        var v = await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(3, [s.Druha]), default);

        Assert.Equal(OdmitnutiProtestu.Stav, v.Odmitnuti);
        Assert.Equal("Protest jde podat až po dojetí rozjížďky.", v.Chyba);
    });

    /// <summary>Telefon lodi, která na regatě není, za ni protestovat nemůže.</summary>
    [Fact]
    public Task Cizi_lod_dostane_zakaz() => VeSveteAsync(async s =>
    {
        var v = await s.Sprava.PodejAsync(
            s.CiziKlic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha]), default);
        Assert.Equal(OdmitnutiProtestu.CiziLod, v.Odmitnuti);

        var (odmitnuti, _) = await s.Sprava.PrehledAsync(s.CiziKlic, s.Serie, s.Zavod, default);
        Assert.Equal(OdmitnutiProtestu.CiziLod, odmitnuti);
    });

    [Fact]
    public Task Na_vlastni_lod_se_neprotestuje() => VeSveteAsync(async s =>
    {
        var v = await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Moje]), default);
        Assert.Equal(OdmitnutiProtestu.Vstup, v.Odmitnuti);
    });

    [Fact]
    public Task Prehled_ukaze_lhutu_a_lode_bez_vlastni() => VeSveteAsync(async s =>
    {
        var (odmitnuti, data) = await s.Sprava.PrehledAsync(s.Klic, s.Serie, s.Zavod, default);

        Assert.Equal(OdmitnutiProtestu.Nic, odmitnuti);
        Assert.Equal([1, 2], data!.Rozjizdky.Select(r => r.Cislo));
        Assert.True(data.Rozjizdky[0].LzePodat);
        Assert.False(data.Rozjizdky[1].LzePodat);
        Assert.Contains(s.Druha, data.Rozjizdky[0].Lode.Select(l => l.PrihlaskaId));
        Assert.DoesNotContain(s.Moje, data.Rozjizdky[0].Lode.Select(l => l.PrihlaskaId));
    });

    /// <summary>
    /// Protestovaná loď vidí, že na ni někdo protestuje; třetí loď ne,
    /// a stažený protest zmizí (Filip, 11. 12. 2026).
    /// </summary>
    [Fact]
    public Task Protestovana_lod_protest_vidi() => VeSveteAsync(async s =>
    {
        var p = (await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha], "ZPJ 10"), default)).Podani!;

        var (_, druha) = await s.Sprava.PrehledAsync(s.DruhaKlic, s.Serie, s.Zavod, default);
        var proti = Assert.Single(druha!.ProtiMne!);
        Assert.Equal(s.Moje, proti.Protestujici.PrihlaskaId);
        Assert.Equal("ZPJ 10", proti.Popis);

        var (_, treti) = await s.Sprava.PrehledAsync(s.TretiKlic, s.Serie, s.Zavod, default);
        Assert.Empty(treti!.ProtiMne!);
        var (_, moje) = await s.Sprava.PrehledAsync(s.Klic, s.Serie, s.Zavod, default);
        Assert.Empty(moje!.ProtiMne!);

        await s.Sprava.StahniAsync(s.Klic, s.Serie, s.Zavod, p.Id, default);
        var (_, po) = await s.Sprava.PrehledAsync(s.DruhaKlic, s.Serie, s.Zavod, default);
        Assert.Empty(po!.ProtiMne!);
    });

    [Fact]
    public Task Stazeni_jde_do_rozhodnuti() => VeSveteAsync(async s =>
    {
        var prvni = (await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha]), default)).Podani!;

        var stazeni = await s.Sprava.StahniAsync(s.Klic, s.Serie, s.Zavod, prvni.Id, default);
        Assert.Equal(OdmitnutiProtestu.Nic, stazeni.Odmitnuti);
        Assert.NotNull(stazeni.Podani!.StazenoV);
        Assert.NotNull((await s.Db.PodaniProtestu.AsNoTracking().SingleAsync(p => p.Id == prvni.Id)).StazenoV);

        // Cizí telefon cizí protest nestáhne.
        var druhy = (await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha]), default)).Podani!;
        Assert.Equal(OdmitnutiProtestu.CiziLod,
            (await s.Sprava.StahniAsync(s.CiziKlic, s.Serie, s.Zavod, druhy.Id, default)).Odmitnuti);

        // Komise rozhodla u lodi z protestu → stáhnout už nejde.
        var vysledek = await s.Db.Vysledky
            .SingleAsync(v => v.RozjizdkaId == s.RozjizdkaId && v.Ucast!.PrihlaskaId == s.Druha);
        vysledek.ProtestZapsanoV = DateTimeOffset.UtcNow.AddSeconds(1);
        await s.Db.SaveChangesAsync();

        var pozde = await s.Sprava.StahniAsync(s.Klic, s.Serie, s.Zavod, druhy.Id, default);
        Assert.Equal(OdmitnutiProtestu.Stav, pozde.Odmitnuti);
    });

    // ---- Přílohy (Filip, 12. 12. 2026) ----

    /// <summary>Úložiště v paměti, které podepisuje jako R2 — jen naoko.</summary>
    internal sealed class PametoveUloziste : IUloziste
    {
        public Dictionary<string, byte[]> Soubory { get; } = [];
        public bool Pripraveno => true;
        public string? VerejnaAdresa => "https://foto.example";

        public Task UlozAsync(string klic, byte[] data, string typ, CancellationToken ct, string? cache = null)
        {
            Soubory[klic] = data;
            return Task.CompletedTask;
        }

        public Task<Stream?> CtiAsync(string klic, CancellationToken ct) =>
            Task.FromResult<Stream?>(Soubory.TryGetValue(klic, out var d) ? new MemoryStream(d) : null);

        public Task SmazAsync(string klic, CancellationToken ct)
        {
            Soubory.Remove(klic);
            return Task.CompletedTask;
        }

        public string? AdresaKeCteni(string klic, TimeSpan platnost) => $"https://r2.test/{klic}?cteni";
        public string? AdresaKZapisu(string klic, string typ, TimeSpan platnost) => $"https://r2.test/{klic}?zapis";

        public Task<long?> VelikostAsync(string klic, CancellationToken ct) =>
            Task.FromResult(Soubory.TryGetValue(klic, out var d) ? (long?)d.LongLength : null);
    }

    private static byte[] Fotka()
    {
        using var obrazek = new SixLabors.ImageSharp.Image<SixLabors.ImageSharp.PixelFormats.Rgba32>(40, 30);
        using var ms = new MemoryStream();
        SixLabors.ImageSharp.ImageExtensions.SaveAsPng(obrazek, ms);
        return ms.ToArray();
    }

    /// <summary>Hlavička ID3 stačí, aby se záznam poznal jako MP3.</summary>
    private static readonly byte[] Zvuk = [.. "ID3"u8.ToArray(), .. new byte[64]];

    private static async Task<PodaniProtestuDto> PodejAsync(Svet s) =>
        (await s.Sprava.PodejAsync(s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha]), default)).Podani!;

    [Fact]
    public Task Priloha_jde_pridat_v_lhute_i_po_ni_do_rozhodnuti() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);

        var foto = await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Foto, Fotka(), null, default);
        Assert.Equal(OdmitnutiProtestu.Nic, foto.Odmitnuti);
        Assert.Equal("image/webp", foto.Data!.Typ);
        Assert.NotNull(foto.Data.Nahled);
        Assert.Equal(2, s.Uloziste.Soubory.Keys.Count(k => k.StartsWith("protesty/")));

        // Rozhodčí lhůtu zkrátil, takže uplynula. Podat nový protest nejde,
        // důkaz k podanému ano.
        var r = await s.Db.Rozjizdky.SingleAsync(x => x.Id == s.RozjizdkaId);
        r.ProtestniLhutaDo = DateTimeOffset.UtcNow.AddMinutes(-1);
        await s.Db.SaveChangesAsync();
        Assert.Equal(OdmitnutiProtestu.Stav,
            (await s.Sprava.PodejAsync(s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha]), default)).Odmitnuti);

        var zvuk = await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 30, default);
        Assert.Equal(OdmitnutiProtestu.Nic, zvuk.Odmitnuti);
        Assert.Equal("audio/mpeg", zvuk.Data!.Typ);

        // Komise rozhodla → 409.
        var v = await s.Db.Vysledky.SingleAsync(x => x.RozjizdkaId == s.RozjizdkaId && x.Ucast!.PrihlaskaId == s.Druha);
        v.ProtestZapsanoV = DateTimeOffset.UtcNow.AddSeconds(1);
        await s.Db.SaveChangesAsync();
        var pozde = await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 30, default);
        Assert.Equal(OdmitnutiProtestu.Stav, pozde.Odmitnuti);
        Assert.Equal(OdmitnutiProtestu.Stav,
            (await s.Sprava.SmazPrilohuAsync(s.Klic, s.Serie, s.Zavod, p.Id, zvuk.Data.Id, default)).Odmitnuti);
    });

    [Fact]
    public Task Stazeny_protest_prilohy_neprijme() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);
        await s.Sprava.StahniAsync(s.Klic, s.Serie, s.Zavod, p.Id, default);
        var v = await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 30, default);
        Assert.Equal(OdmitnutiProtestu.Stav, v.Odmitnuti);
    });

    /// <summary>Přidávat smí jen podávající loď — ani protestovaná, ani cizí.</summary>
    [Fact]
    public Task Cizi_lod_prilohu_neprida() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);
        foreach (var klic in new[] { s.DruhaKlic, s.TretiKlic, s.CiziKlic })
        {
            var v = await s.Sprava.PridejSouborAsync(klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 30, default);
            Assert.Equal(OdmitnutiProtestu.CiziLod, v.Odmitnuti);
            Assert.Equal(OdmitnutiProtestu.CiziLod,
                (await s.Sprava.ZalozVideoAsync(klic, s.Serie, s.Zavod, p.Id,
                    new VideoKProtestuVstup(1000, 10, "video/mp4"), default)).Odmitnuti);
        }
        Assert.Empty(s.Uloziste.Soubory);
    });

    [Fact]
    public Task Limity_poctu_velikosti_a_delky() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);
        Task<UkonPrilohy<NahraniVideaDto>> Video(long b, int sek, string typ = "video/mp4") =>
            s.Sprava.ZalozVideoAsync(s.Klic, s.Serie, s.Zavod, p.Id, new VideoKProtestuVstup(b, sek, typ), default);

        Assert.Equal(OdmitnutiProtestu.Vstup, (await Video(PrilohyProtestu.NejvicVideo + 1, 30)).Odmitnuti);
        Assert.Equal(OdmitnutiProtestu.Vstup, (await Video(1000, 61)).Odmitnuti);
        Assert.Equal(OdmitnutiProtestu.Vstup, (await Video(1000, 30, "video/avi")).Odmitnuti);
        Assert.Equal(OdmitnutiProtestu.Vstup,
            (await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 301, default)).Odmitnuti);
        Assert.Equal(OdmitnutiProtestu.Vstup,
            (await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Foto, "nic"u8.ToArray(), null, default)).Odmitnuti);

        for (var i = 0; i < PrilohyProtestu.NejvicPriloh; i++)
            Assert.Equal(OdmitnutiProtestu.Nic,
                (await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 10, default)).Odmitnuti);
        var jedenacta = await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 10, default);
        Assert.Equal(OdmitnutiProtestu.Vstup, jedenacta.Odmitnuti);
        Assert.Equal(OdmitnutiProtestu.Vstup, (await Video(1000, 30)).Odmitnuti);
    });

    /// <summary>
    /// Video jde rovnou do úložiště: adresa, nahrání, potvrzení. Bez souboru
    /// v úložišti se potvrdit nedá.
    /// </summary>
    [Fact]
    public Task Video_podepsanou_adresou() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);
        var n = (await s.Sprava.ZalozVideoAsync(s.Klic, s.Serie, s.Zavod, p.Id,
            new VideoKProtestuVstup(2048, 42, "video/quicktime"), default)).Data!;
        Assert.Contains("?zapis", n.Nahrat);

        Assert.Equal(OdmitnutiProtestu.Stav,
            (await s.Sprava.DokonciVideoAsync(s.Klic, s.Serie, s.Zavod, p.Id, n.Id, default)).Odmitnuti);
        // Nepotvrzené video posádka ani komise nevidí.
        var (_, pred) = await s.Sprava.PrehledAsync(s.Klic, s.Serie, s.Zavod, default);
        Assert.Empty(pred!.Podane.Single().Prilohy!);

        var klic = await s.Db.PrilohyProtestu.AsNoTracking().Where(x => x.Id == n.Id).Select(x => x.Klic).SingleAsync();
        s.Uloziste.Soubory[klic] = new byte[2048];
        var hotovo = await s.Sprava.DokonciVideoAsync(s.Klic, s.Serie, s.Zavod, p.Id, n.Id, default);
        Assert.Equal(OdmitnutiProtestu.Nic, hotovo.Odmitnuti);
        Assert.Equal(DruhPrilohy.Video, hotovo.Data!.Druh);
        Assert.Equal(42, hotovo.Data.Sekund);
    });

    /// <summary>
    /// Přílohy vidí obě strany protestu (Filip, 12. 12. 2026, ZPJ 63.6),
    /// třetí loď ne.
    /// </summary>
    [Fact]
    public Task Prilohy_vidi_obe_strany_treti_lod_ne() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);
        await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Foto, Fotka(), null, default);

        var (_, moje) = await s.Sprava.PrehledAsync(s.Klic, s.Serie, s.Zavod, default);
        var vlastni = Assert.Single(moje!.Podane.Single().Prilohy!);
        Assert.StartsWith("https://r2.test/protesty/", vlastni.Adresa);
        Assert.NotNull(vlastni.PlatiDo);

        var (_, druha) = await s.Sprava.PrehledAsync(s.DruhaKlic, s.Serie, s.Zavod, default);
        Assert.Single(druha!.ProtiMne!.Single().Prilohy!);

        var (_, treti) = await s.Sprava.PrehledAsync(s.TretiKlic, s.Serie, s.Zavod, default);
        Assert.Empty(treti!.ProtiMne!);
        Assert.Empty(treti.Podane);

        // Bez doplnění (pomocník u vody v přehledu správy) přílohy nejsou.
        var zavodId = await s.Db.Zavody.Where(z => z.Slug == s.Zavod).Select(z => z.Id).SingleAsync();
        Assert.Null((await s.Sprava.PodaniAsync(zavodId, default)).Single().Prilohy);
    });

    [Fact]
    public Task Smazani_vlastni_prilohy_jde_do_fronty_uklidu() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);
        var f = (await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Foto, Fotka(), null, default)).Data!;

        Assert.Equal(OdmitnutiProtestu.CiziLod,
            (await s.Sprava.SmazPrilohuAsync(s.DruhaKlic, s.Serie, s.Zavod, p.Id, f.Id, default)).Odmitnuti);
        Assert.Equal(OdmitnutiProtestu.Nic,
            (await s.Sprava.SmazPrilohuAsync(s.Klic, s.Serie, s.Zavod, p.Id, f.Id, default)).Odmitnuti);

        Assert.False(await s.Db.PrilohyProtestu.AnyAsync(x => x.Id == f.Id));
        var id = f.Id.ToString("N");
        Assert.Equal(2, await s.Db.SouboryKeSmazani.CountAsync(x => x.Klic.Contains(id)));
    });

    /// <summary>Přílohy zmizí 30 dní po uznání regaty, dřív ne.</summary>
    [Fact]
    public Task Retence_po_uznani() => VeSveteAsync(async s =>
    {
        var p = await PodejAsync(s);
        var f = (await s.Sprava.PridejSouborAsync(s.Klic, s.Serie, s.Zavod, p.Id, DruhPrilohy.Zvuk, Zvuk, 5, default)).Data!;
        var zavod = await s.Db.Zavody.SingleAsync(z => z.Slug == s.Zavod);
        var ted = DateTimeOffset.UtcNow;

        zavod.VysledkyUznanoV = ted.AddDays(-29);
        await s.Db.SaveChangesAsync();
        await UklidPrilohProtestu.UklidAsync(s.Db, ted, default);
        Assert.True(await s.Db.PrilohyProtestu.AnyAsync(x => x.Id == f.Id));

        zavod.VysledkyUznanoV = ted.AddDays(-31);
        await s.Db.SaveChangesAsync();
        await UklidPrilohProtestu.UklidAsync(s.Db, ted, default);
        Assert.False(await s.Db.PrilohyProtestu.AnyAsync(x => x.Id == f.Id));
        var id = f.Id.ToString("N");
        Assert.True(await s.Db.SouboryKeSmazani.AnyAsync(x => x.Klic.Contains(id)));
    });

    /// <summary>
    /// <b>Vypnuté protesty</b> (Filip, 12. 12. 2026): podání se odmítne
    /// konfliktem s větou, přehled je prázdný s příznakem — a podaný protest
    /// nezmizí, po zapnutí je zpátky.
    /// </summary>
    [Fact]
    public Task Vypnute_protesty_odmitnou_podani_a_schovaji_podane() => VeSveteAsync(async s =>
    {
        var podany = (await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha], "ZPJ 10"), default)).Podani!;

        var zavod = await s.Db.Zavody.SingleAsync(z => z.Slug == s.Zavod);
        zavod.ProtestyVypnute = true;
        await s.Db.SaveChangesAsync();

        var v = await s.Sprava.PodejAsync(
            s.Klic, s.Serie, s.Zavod, new PodaniProtestuVstup(1, [s.Druha]), default);
        Assert.Equal(OdmitnutiProtestu.Stav, v.Odmitnuti);
        Assert.Equal(Protesty.Vypnute, v.Chyba);
        Assert.Equal(OdmitnutiProtestu.Stav,
            (await s.Sprava.StahniAsync(s.Klic, s.Serie, s.Zavod, podany.Id, default)).Odmitnuti);

        var (odmitnuti, data) = await s.Sprava.PrehledAsync(s.Klic, s.Serie, s.Zavod, default);
        Assert.Equal(OdmitnutiProtestu.Nic, odmitnuti);
        Assert.False(data!.ProtestyZapnute);
        Assert.Empty(data.Rozjizdky);
        Assert.Empty(data.Podane);
        Assert.Empty(data.ProtiMne!);
        var (_, druha) = await s.Sprava.PrehledAsync(s.DruhaKlic, s.Serie, s.Zavod, default);
        Assert.Empty(druha!.ProtiMne!);

        // Nic se nesmazalo; po zapnutí je podání zpátky.
        Assert.True(await s.Db.PodaniProtestu.AnyAsync(p => p.Id == podany.Id && p.StazenoV == null));
        zavod.ProtestyVypnute = false;
        await s.Db.SaveChangesAsync();
        var (_, zase) = await s.Sprava.PrehledAsync(s.Klic, s.Serie, s.Zavod, default);
        Assert.True(zase!.ProtestyZapnute);
        Assert.Equal([podany.Id], zase.Podane.Select(p => p.Id));
    });
}
