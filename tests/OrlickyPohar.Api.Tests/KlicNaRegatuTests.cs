using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>Kdy klíč na regatu platí — bez databáze.</summary>
public class KlicNaRegatuCisteTests
{
    [Fact]
    public void Klic_na_regatu_plati_od_prazske_pulnoci_do_poledne_po_regate()
    {
        // Letní čas: +02:00.
        Assert.Equal(new DateTimeOffset(2027, 8, 13, 22, 0, 0, TimeSpan.Zero),
            KliceSprava.ZacatekKliceNaRegatu(new DateOnly(2027, 8, 14)));
        Assert.Equal(new DateTimeOffset(2027, 8, 16, 10, 0, 0, TimeSpan.Zero),
            KliceSprava.KonecKliceNaRegatu(new DateOnly(2027, 8, 15)));
    }

    [Fact]
    public void Klic_na_regatu_po_konci_neplati_staly_plati_dal()
    {
        var konec = new DateTimeOffset(2027, 8, 16, 10, 0, 0, TimeSpan.Zero);
        var naRegatu = new KlicLodi { Otisk = "x", PlatiDo = konec };
        var staly = new KlicLodi { Otisk = "y" };

        Assert.True(naRegatu.PlatnyV(konec.AddMinutes(-1)));
        Assert.False(naRegatu.PlatnyV(konec));
        Assert.True(staly.PlatnyV(konec.AddYears(1)));
    }
}

/// <summary>
/// QR na regatu (konzilium posádky na regatu, ZÁVĚR bod 2; ergonomie,
/// krok 3): vydá ho jen majitel nebo kapitán, jen na regatu, kterou loď
/// jede, a klíč z něj po regatě zanikne.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class KlicNaRegatuTests(PostgresFixture fixture)
{
    private sealed class Hodiny(DateTimeOffset ted) : TimeProvider
    {
        public DateTimeOffset Ted { get; set; } = ted;
        public override DateTimeOffset GetUtcNow() => Ted;
    }

    private sealed record Pole(Guid Kapitan, Guid Posadka, int LodId, int ZavodId, int CiziZavodId, DateOnly Den);

    private async Task<(HttpClient Klient, Guid Id)> UcetAsync(string kdo)
    {
        var subjekt = $"{kdo}-{Guid.NewGuid():N}";
        var klient = fixture.KlientJako(subjekt, kdo, $"{subjekt}@example.test");
        (await klient.GetAsync("/ja")).EnsureSuccessStatusCode();
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var id = await db.Vazby.Where(v => v.Subject == subjekt).Select(v => v.UzivatelId).SingleAsync();
        return (klient, id);
    }

    private async Task<Pole> PoleAsync(AppDbContext db, Guid? kapitanId = null, Guid? posadkaId = null)
    {
        var znacka = Guid.NewGuid().ToString("N")[..10];
        var den = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(7);

        var kapitan = kapitanId is { } k ? await db.Uzivatele.SingleAsync(u => u.Id == k)
            : new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Kapitán B" };
        var posadka = posadkaId is { } p ? await db.Uzivatele.SingleAsync(u => u.Id == p)
            : new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Posádka B" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = $"B{znacka}" };
        if (kapitanId is null) db.Uzivatele.Add(kapitan);
        if (posadkaId is null) db.Uzivatele.Add(posadka);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var lod = new Lod { Nazev = $"LOĎ B {znacka}", CisloPlachty = $"CZE {znacka[..5]}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        await db.SaveChangesAsync();
        db.VazbyKLodim.AddRange(
            new VazbaKLodi { LodId = lod.Id, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan },
            new VazbaKLodi { LodId = lod.Id, UzivatelId = posadka.Id, Role = RoleKLodi.Posadka });

        var serie = new Serie { Slug = $"regatovy-{znacka}", Nazev = "Klíč na regatu", Rok = den.Year };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();
        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"fxck-{znacka}", Nazev = "FxCK Cancer", Datum = den, DatumKonce = den.AddDays(1),
        };
        var cizi = new Zavod { SerieId = serie.Id, Slug = $"cizi-{znacka}", Nazev = "Cizí regata", Datum = den };
        db.Zavody.AddRange(zavod, cizi);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska
        {
            SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena,
        };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id });
        await db.SaveChangesAsync();

        return new Pole(kapitan.Id, posadka.Id, lod.Id, zavod.Id, cizi.Id, den);
    }

    private (AppDbContext Db, KliceSprava Klice, Hodiny Hodiny) Sluzby()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hodiny = new Hodiny(DateTimeOffset.UtcNow);
        return (db, new KliceSprava(db, hodiny), hodiny);
    }

    [Fact]
    public async Task Regaty_pro_qr_jsou_jen_ty_ktere_lod_jede()
    {
        var (db, klice, _) = Sluzby();
        var pole = await PoleAsync(db);

        var regaty = await klice.RegatyProKlicAsync(pole.LodId, default);

        var r = Assert.Single(regaty);
        Assert.Equal(pole.ZavodId, r.ZavodId);
        Assert.Equal(pole.Den.AddDays(1), r.DatumKonce);
    }

    [Fact]
    public async Task Klic_z_qr_na_regatu_nese_regatu_a_plati_jen_po_jeji_dobu()
    {
        var (db, klice, hodiny) = Sluzby();
        var pole = await PoleAsync(db);
        var regata = (await klice.RegatyProKlicAsync(pole.LodId, default)).Single();

        var p = await klice.PozviAsync(pole.LodId, pole.Kapitan, "Petr", default, regata);
        Assert.Equal("FxCK Cancer", p.Regata);
        Assert.Equal(pole.Den.AddDays(1), p.RegataDo);

        var (nahled, _) = await klice.NahledAsync(p.Kod, default);
        Assert.Equal(pole.ZavodId, nahled!.ZavodId);

        var (u, duvod) = await klice.ZkusUplatnitAsync(p.KratkyKod, default);
        Assert.Null(duvod);
        Assert.Equal(pole.ZavodId, u!.ZavodId);
        Assert.Equal(KliceSprava.ZacatekKliceNaRegatu(pole.Den), u.PlatiOd);
        Assert.Equal(KliceSprava.KonecKliceNaRegatu(pole.Den.AddDays(1)), u.PlatiDo);

        // Během regaty klíč platí, po ní zanikne a z výpisu kapitána zmizí.
        hodiny.Ted = u.PlatiDo!.Value.AddHours(-1);
        Assert.NotNull(await klice.OverAsync(u.Klic, default));
        Assert.Contains(await klice.SeznamAsync(pole.LodId, default), k => k.Regata == "FxCK Cancer");

        hodiny.Ted = u.PlatiDo.Value;
        Assert.Null(await klice.OverAsync(u.Klic, default));
        Assert.DoesNotContain(await klice.SeznamAsync(pole.LodId, default), k => k.ZavodId == pole.ZavodId);
    }

    [Fact]
    public async Task Pozvanka_na_regatu_neprezije_regatu()
    {
        var (db, klice, hodiny) = Sluzby();
        var pole = await PoleAsync(db);
        var regata = (await klice.RegatyProKlicAsync(pole.LodId, default)).Single();
        // Druhý den regaty večer: 48 hodin by přesáhlo konec regaty.
        hodiny.Ted = KliceSprava.ZacatekKliceNaRegatu(pole.Den.AddDays(1)).AddHours(20);

        var p = await klice.PozviAsync(pole.LodId, pole.Kapitan, null, default, regata);

        Assert.Equal(KliceSprava.KonecKliceNaRegatu(pole.Den.AddDays(1)), p.PlatiDo);
    }

    [Fact]
    public async Task Qr_na_regatu_vyda_jen_kapitan_a_jen_na_regatu_kterou_lod_jede()
    {
        var (kapitan, kapitanId) = await UcetAsync("kapitan");
        var (posadka, posadkaId) = await UcetAsync("posadka");
        var (db, _, _) = Sluzby();
        var pole = await PoleAsync(db, kapitanId, posadkaId);

        var ok = await kapitan.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { zavodId = pole.ZavodId });
        Assert.Equal(System.Net.HttpStatusCode.Created, ok.StatusCode);

        var cizi = await kapitan.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { zavodId = pole.CiziZavodId });
        Assert.Equal(System.Net.HttpStatusCode.Conflict, cizi.StatusCode);

        var zPosadky = await posadka.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { zavodId = pole.ZavodId });
        Assert.Equal(System.Net.HttpStatusCode.Forbidden, zPosadky.StatusCode);

        // Stálou pozvánku vydá posádka dál.
        var stala = await posadka.PostAsJsonAsync($"/ja/lode/{pole.LodId}/klice", new { jmeno = "Jarda" });
        Assert.Equal(System.Net.HttpStatusCode.Created, stala.StatusCode);
    }
}
