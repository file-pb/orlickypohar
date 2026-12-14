using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Boje;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Klice;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Pokyn komise na celý den</b> (R41, Filip 11. 12. 2026): vesty a zákaz
/// spinakrů platí i v dalších rozjížďkách téže regaty, pokyn na jednu
/// rozjížďku ne. Posádka vidí obojí na obrazovce Moje regata.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class PokynKomiseTests(PostgresFixture fixture)
{
    private sealed class Hodiny(DateTimeOffset ted) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => ted;
    }

    // 10:00 v Praze (léto, +2).
    private static readonly DateTimeOffset Ted = new(2027, 6, 12, 8, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task Pokyn_na_den_vidi_posadka_i_v_dalsi_rozjizdce()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..10];

        var u = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Rozhodčí {znacka}" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Uzivatele.Add(u);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var lod = new Lod { Nazev = $"POKYN {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        var serie = new Serie { Slug = $"pokyn-{znacka}", Nazev = "Pokyny", Rok = 2027 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Pokynová regata",
            Datum = DateOnly.FromDateTime(Ted.UtcDateTime),
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id });

        var prvni = new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Dokoncena, StartV = Ted.AddHours(-2),
        };
        var druha = new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = 2, Stav = StavRozjizdky.Probiha, StartV = Ted.AddMinutes(-20),
        };
        db.Rozjizdky.AddRange(prvni, druha);
        var klic = new KlicLodi
        {
            LodId = lod.Id,
            Otisk = Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N"),
            Jmeno = $"Posádka {znacka}",
            VydalUcetId = u.Id,
            VydanV = Ted.AddDays(-1),
        };
        db.Klice.Add(klic);
        await db.SaveChangesAsync();

        UkonZaJizdy Pokyn(Rozjizdka r, string text, RozsahPokynu rozsah, DateTimeOffset kdy) => new()
        {
            RozjizdkaId = r.Id, Druh = DruhUkonu.Pokyn, Poznamka = text, Rozsah = rozsah,
            VyhlasenoV = kdy, ZapsanoV = kdy, VyhlasilId = u.Id,
        };
        db.UkonyZaJizdy.AddRange(
            Pokyn(prvni, "Zákaz spinakrů", RozsahPokynu.Den, Ted.AddHours(-2)),
            Pokyn(prvni, "Jen první rozjížďka", RozsahPokynu.Rozjizdka, Ted.AddHours(-2)),
            // Včerejší pokyn na den dnes neplatí.
            Pokyn(prvni, "Včerejší vesty", RozsahPokynu.Den, Ted.AddDays(-1)));
        db.UkonyZaJizdy.Add(new UkonZaJizdy
        {
            RozjizdkaId = druha.Id, Druh = DruhUkonu.Pokyn, VlajkaY = true,
            Poznamka = "Vlajka Y: záchranné vesty na sebe.",
            VyhlasenoV = Ted.AddMinutes(-5), ZapsanoV = Ted.AddMinutes(-5), VyhlasilId = u.Id,
        });
        await db.SaveChangesAsync();

        var dnes = await new ZavodnikSprava(db, new Hodiny(Ted)).DnesAsync(klic, default);

        Assert.NotNull(dnes);
        Assert.Equal(2, dnes.Rozjizdka);
        Assert.Equal(
            ["Zákaz spinakrů", "Vlajka Y: záchranné vesty na sebe."],
            dnes.Pokyny.Select(p => p.Veta).ToArray());
        Assert.True(dnes.Pokyny[0].NaCelyDen);
        Assert.Null(dnes.Pokyny[0].Vlajka);
        Assert.Equal("Y", dnes.Pokyny[1].Vlajka);

        // Tabule a správa: co platí teď, nejnovější první. Pokyn na první
        // rozjížďku po startu druhé neplatí, včerejší taky ne.
        var platne = await new UkonyZaJizdySprava(db, new Hodiny(Ted)).PlatnePokynyAsync(zavod.Id, default);
        Assert.Equal(
            ["Vlajka Y: záchranné vesty na sebe.", "Zákaz spinakrů"],
            platne.Select(p => p.Text).ToArray());
        Assert.Equal(("Y", false, 2), (platne[0].Vlajka, platne[0].NaCelyDen, platne[0].Rozjizdka));
        Assert.Equal((null, true, 1), (platne[1].Vlajka, platne[1].NaCelyDen, platne[1].Rozjizdka));

        // Před startem druhé platil i pokyn na první rozjížďku.
        var predStartem = await new UkonyZaJizdySprava(db, new Hodiny(Ted.AddMinutes(-30)))
            .PlatnePokynyAsync(zavod.Id, default);
        Assert.Contains(predStartem, p => p.Text == "Jen první rozjížďka");

        // DR10: mezi rozjížďkami, když další ještě není ohlášená, posádka
        // dál vidí pokyny na celý den — dřív bez rozjížďky nedostala nic.
        druha.Stav = StavRozjizdky.Dokoncena;
        await db.SaveChangesAsync();
        var mezi = await new ZavodnikSprava(db, new Hodiny(Ted)).DnesAsync(klic, default);
        Assert.NotNull(mezi);
        Assert.Null(mezi.Rozjizdka);
        Assert.Equal(["Zákaz spinakrů"], mezi.Pokyny.Select(p => p.Veta).ToArray());
    }

    /// <summary>
    /// <b>Zkrácení dráhy na kartě posádky</b> (ZA1-4): jako další pokyn,
    /// s vlajkou S a jménem značky, kde je nový cíl. Po zrušení zkrácení
    /// zmizí.
    /// </summary>
    [Fact]
    public async Task Zkraceni_drahy_vidi_posadka_jako_pokyn_s_vlajkou_S()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..10];

        var u = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Rozhodčí {znacka}" };
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Uzivatele.Add(u);
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        var lod = new Lod { Nazev = $"ZKRAT {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        var serie = new Serie { Slug = $"zkrat-{znacka}", Nazev = "Zkrácení", Rok = 2027 };
        db.Serie.Add(serie);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Kajutové" };
        db.Kategorie.Add(kategorie);
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = $"regata-{znacka}", Nazev = "Zkrácená regata",
            Datum = DateOnly.FromDateTime(Ted.UtcDateTime),
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        db.Ucasti.Add(new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id });

        var rozjizdka = new Rozjizdka
        {
            ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Probiha, StartV = Ted.AddMinutes(-30),
        };
        db.Rozjizdky.Add(rozjizdka);
        var klic = new KlicLodi
        {
            LodId = lod.Id,
            Otisk = Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N"),
            Jmeno = $"Posádka {znacka}",
            VydalUcetId = u.Id,
            VydanV = Ted.AddDays(-1),
        };
        db.Klice.Add(klic);
        Boje Boje(string nazev) => new()
        {
            ZavodId = zavod.Id, Nazev = nazev, Poradi = 1, Sirka = 49.516, Delka = 14.165,
            PostavenaV = Ted, PostavilId = u.Id,
        };
        var navetrna = Boje("Návětrná 1");
        var cil = Boje("Cíl");
        db.Boje.AddRange(navetrna, cil);
        await db.SaveChangesAsync();

        var trat = new Trat { ZavodId = zavod.Id, RozjizdkaId = rozjizdka.Id, ZalozenaV = Ted };
        db.Trate.Add(trat);
        await db.SaveChangesAsync();
        var prvni = new PrvekTrati
        {
            TratId = trat.Id, Typ = TypPrvku.OtocnaBoje, Poradi = 1, Strana = StranaPrvku.PoLeve,
            BojeAId = navetrna.Id,
        };
        db.PrvkyTrati.AddRange(prvni, new PrvekTrati
        {
            TratId = trat.Id, Typ = TypPrvku.OtocnaBoje, Poradi = 2, Strana = StranaPrvku.PoLeve,
            BojeAId = cil.Id,
        });
        await db.SaveChangesAsync();

        var trate = new TratSprava(db, new Hodiny(Ted.AddMinutes(-10)),
            scope.ServiceProvider.GetRequiredService<OrlickyPohar.Api.Features.Fotky.IUloziste>());
        Assert.Null(await trate.ZkratAsync(zavod.Id, trat.Id, prvni.Id, u.Id, default));

        var dnes = await new ZavodnikSprava(db, new Hodiny(Ted)).DnesAsync(klic, default);
        var pokyn = Assert.Single(dnes!.Pokyny);
        Assert.Equal(
            ("Zkraceno", "Dráha zkrácena · cíl: Návětrná 1", "S"),
            (pokyn.Druh, pokyn.Veta, pokyn.Vlajka));
        Assert.Equal(Ted.AddMinutes(-10), pokyn.VyhlasenoV);

        Assert.Null(await trate.ZrusZkraceniAsync(zavod.Id, trat.Id, default));
        var potom = await new ZavodnikSprava(db, new Hodiny(Ted)).DnesAsync(klic, default);
        Assert.Empty(potom!.Pokyny);
    }
}
