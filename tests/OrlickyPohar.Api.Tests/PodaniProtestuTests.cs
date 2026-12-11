using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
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
        KlicLodi DruhaKlic, KlicLodi TretiKlic);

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

        await co(new Svet(
            db, new PodaniProtestuSprava(db, TimeProvider.System),
            db.Klice.Single(k => k.LodId == lode[0].Id), db.Klice.Single(k => k.LodId == lode[2].Id),
            serie.Slug, zavod.Slug, prihlasky[0].Id, prihlasky[1].Id, rozjizdky[0].Id,
            db.Klice.Single(k => k.LodId == lode[1].Id), db.Klice.Single(k => k.LodId == lode[3].Id)));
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
}
