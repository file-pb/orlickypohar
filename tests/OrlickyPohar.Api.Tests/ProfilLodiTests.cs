using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Profil lodi pro schválení</b> (PL6-2 až PL6-4): co je proti minulé
/// regatě nové, kolik regat loď letos jela a jestli přihlášku poslal někdo
/// jiný než majitel nebo kapitán.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ProfilLodiTests(PostgresFixture fixture)
{
    private sealed record Pole(int Minula, int Dnesni, int Nova, int Stara);

    private static async Task<Pole> PoleAsync(AppDbContext db)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"profil-{znacka}", Nazev = "Profil", Rok = 2027 };
        db.Serie.Add(serie);
        var majitel = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        var karel = new Osoba { Jmeno = "Karel", Prijmeni = znacka };
        var marketa = new Osoba { Jmeno = "Markéta", Prijmeni = znacka };
        db.Osoby.AddRange(majitel, karel, marketa);
        var kapitan = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Kapitán {znacka}", ZalozenV = DateTimeOffset.UtcNow };
        var cizi = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Cizí {znacka}", ZalozenV = DateTimeOffset.UtcNow };
        db.Uzivatele.AddRange(kapitan, cizi);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        db.Kategorie.Add(kategorie);
        var stara = new Lod { Nazev = $"FILOZEP {znacka}", MajitelId = majitel.Id };
        var nova = new Lod { Nazev = $"NOVÁ {znacka}", MajitelId = majitel.Id };
        db.Lode.AddRange(stara, nova);
        var minula = new Zavod
        {
            SerieId = serie.Id, Slug = "minula", Nazev = "Minulá", Datum = new DateOnly(2027, 5, 1),
            Stav = StavZavodu.Odjety,
        };
        var dnesni = new Zavod
        {
            SerieId = serie.Id, Slug = "dnesni", Nazev = "Dnešní", Datum = new DateOnly(2027, 6, 1),
            Stav = StavZavodu.Vypsany,
        };
        db.Zavody.AddRange(minula, dnesni);
        await db.SaveChangesAsync();
        db.VazbyKLodim.Add(new VazbaKLodi { LodId = stara.Id, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan });

        var pStara = new Prihlaska { SerieId = serie.Id, LodId = stara.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena };
        var pNova = new Prihlaska { SerieId = serie.Id, LodId = nova.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena };
        db.Prihlasky.AddRange(pStara, pNova);
        await db.SaveChangesAsync();

        db.Ucasti.Add(new Ucast
        {
            ZavodId = minula.Id, PrihlaskaId = pStara.Id, Stav = StavUcasti.Potvrzena,
            KormidelnikId = karel.Id, PoznavaciZnak = "bílý trup",
        });
        var dnes = new Ucast
        {
            ZavodId = dnesni.Id, PrihlaskaId = pStara.Id, Stav = StavUcasti.Pozadavek,
            KormidelnikId = marketa.Id, PoznavaciZnak = "žlutý trup",
        };
        dnes.Zmeny.Add(new ZmenaUcasti { Na = StavUcasti.Pozadavek, Kdy = DateTimeOffset.UtcNow, UzivatelId = cizi.Id });
        var dnesNova = new Ucast { ZavodId = dnesni.Id, PrihlaskaId = pNova.Id, Stav = StavUcasti.Pozadavek };
        dnesNova.Zmeny.Add(new ZmenaUcasti { Na = StavUcasti.Pozadavek, Kdy = DateTimeOffset.UtcNow, UzivatelId = kapitan.Id });
        db.Ucasti.AddRange(dnes, dnesNova);
        await db.SaveChangesAsync();
        return new Pole(minula.Id, dnesni.Id, pNova.Id, pStara.Id);
    }

    [Fact]
    public async Task Profil_rika_co_je_nove_a_kdo_prihlasuje()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var pole = await PoleAsync(db);

        var prehled = await scope.ServiceProvider.GetRequiredService<PrihlaskySprava>()
            .PrehledAsync(pole.Dnesni, poradatel: false, default, rozhodci: true);

        var stara = prehled.Lode.Single(l => l.PrihlaskaId == pole.Stara).Profil!;
        Assert.False(stara.NovaLod);
        Assert.Equal(1, stara.RegatVRocniku);
        Assert.Equal("žlutý trup", stara.PoznavaciZnak);
        Assert.Equal(["znak", "kapitan"], stara.Nove);
        // Přihlášku poslal účet, který u lodi není majitel ani kapitán.
        Assert.True(stara.PrihlasujeJiny);

        var nova = prehled.Lode.Single(l => l.PrihlaskaId == pole.Nova).Profil!;
        Assert.True(nova.NovaLod);
        Assert.Equal(0, nova.RegatVRocniku);
        Assert.Empty(nova.Nove);
        Assert.True(nova.PrihlasujeJiny); // kapitán jiné lodi

        // Minulá regata: loď tam jela, profil nemá s čím srovnat.
        var minula = await scope.ServiceProvider.GetRequiredService<PrihlaskySprava>()
            .PrehledAsync(pole.Minula, poradatel: false, default, rozhodci: true);
        Assert.True(minula.Lode.Single(l => l.PrihlaskaId == pole.Stara).Profil!.NovaLod);
    }
}
