using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Okna;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Smernice;
using OrlickyPohar.Api.Features.Zavody;
using UklidZkusebnichDat = OrlickyPohar.Api.Migrations.UklidZkusebnichDat;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Datová migrace <see cref="UklidZkusebnichDat"/> nad ročníkem, který
/// vypadá jako produkční 2027: smaže přesně soupis a nic víc. Ročník má
/// vlastní slug, protože databázi sdílí celá kolekce.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class UklidZkusebnichDatTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Rijen = new(2026, 10, 24, 18, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task Smaze_soupis_a_nic_vic()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..10];

        var u = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Správce {znacka}" };
        db.Uzivatele.Add(u);
        var filip = new Osoba { Jmeno = "Filip", Prijmeni = znacka };
        var zkouska = new Osoba { Jmeno = "Zkouška", Prijmeni = $"Ověření {znacka}" };
        var jarda = new Osoba { Jmeno = "Jarda", Prijmeni = $"Pála {znacka}" };
        db.Osoby.AddRange(filip, zkouska, jarda);
        await db.SaveChangesAsync();

        var relax = new Lod { Nazev = $"Relax {znacka}", MajitelId = filip.Id };
        var lodZkouska = new Lod { Nazev = "ZKOUŠKA — smazat", MajitelId = zkouska.Id };
        var test3 = new Lod { Nazev = "test3", CisloPlachty = "123435", MajitelId = jarda.Id };
        db.Lode.AddRange(relax, lodZkouska, test3);
        var serie = new Serie { Slug = $"uklid-{znacka}", Nazev = "Úklid", Rok = 2027 };
        var jina = new Serie { Slug = $"jiny-{znacka}", Nazev = "Jiný ročník", Rok = 2026 };
        db.Serie.AddRange(serie, jina);
        await db.SaveChangesAsync();

        var kat = new Kategorie { SerieId = serie.Id, Nazev = "Nad7m" };
        var katJina = new Kategorie { SerieId = jina.Id, Nazev = "Nad7m" };
        db.Kategorie.AddRange(kat, katJina);
        var jarni = new Zavod
        {
            SerieId = serie.Id, Slug = UklidZkusebnichDat.Zavod, Nazev = "Jarní vítr",
            Datum = new DateOnly(2027, 5, 15), Stav = StavZavodu.Vypsany,
            ProcesniDej = true, VysledkyUznanoV = Rijen, KonecDneV = Rijen,
        };
        var dalsi = new Zavod
        {
            SerieId = serie.Id, Slug = "izolepa", Nazev = "Izolepa", Datum = new DateOnly(2027, 7, 31),
        };
        db.Zavody.AddRange(jarni, dalsi);
        await db.SaveChangesAsync();

        var pRelax = new Prihlaska { SerieId = serie.Id, LodId = relax.Id, KategorieId = kat.Id };
        var pZkouska = new Prihlaska { SerieId = serie.Id, LodId = lodZkouska.Id, KategorieId = kat.Id };
        var pTest3 = new Prihlaska { SerieId = serie.Id, LodId = test3.Id, KategorieId = kat.Id };
        // test3 jezdí i jinde: tam přihláška zůstane, a s ní loď i majitel.
        var pTest3Jinde = new Prihlaska { SerieId = jina.Id, LodId = test3.Id, KategorieId = katJina.Id };
        db.Prihlasky.AddRange(pRelax, pZkouska, pTest3, pTest3Jinde);
        await db.SaveChangesAsync();

        var uRelax = new Ucast { ZavodId = jarni.Id, PrihlaskaId = pRelax.Id };
        var uZkouska = new Ucast { ZavodId = jarni.Id, PrihlaskaId = pZkouska.Id, KormidelnikId = zkouska.Id };
        var uRelaxDalsi = new Ucast { ZavodId = dalsi.Id, PrihlaskaId = pRelax.Id };
        db.Ucasti.AddRange(uRelax, uZkouska, uRelaxDalsi);
        var r1 = new Rozjizdka { ZavodId = jarni.Id, Cislo = 1, Stav = StavRozjizdky.Dokoncena, StartV = Rijen };
        var r4 = new Rozjizdka { ZavodId = jarni.Id, Cislo = 4, Stav = StavRozjizdky.Probiha, StartV = Rijen };
        var rDalsi = new Rozjizdka { ZavodId = dalsi.Id, Cislo = 1, Stav = StavRozjizdky.Planovana };
        db.Rozjizdky.AddRange(r1, r4, rDalsi);
        db.Okna.Add(new OknoRegaty
        {
            ZavodId = jarni.Id, Den = 1, OtevrenoV = Rijen, OtevrelId = u.Id, TvrdyKonec = Rijen.AddHours(14),
        });
        var smernice = new PlachetniSmernice
        {
            Id = Guid.NewGuid(), ZavodId = jarni.Id, Verze = 1, Nazev = "smernice.pdf",
            VyvesilId = u.Id, VyveseneV = Rijen,
        };
        db.Smernice.Add(smernice);
        await db.SaveChangesAsync();

        db.Vysledky.AddRange(
            new Vysledek { RozjizdkaId = r1.Id, UcastId = uRelax.Id, PoradiVCili = 1 },
            new Vysledek { RozjizdkaId = r1.Id, UcastId = uZkouska.Id, PoradiVCili = 2 });
        db.UkonyZaJizdy.Add(new UkonZaJizdy
        {
            RozjizdkaId = r4.Id, Druh = DruhUkonu.Pokyn, Poznamka = "Zákaz spinakrů", VyhlasenoV = Rijen,
            VyhlasilId = u.Id,
        });
        await db.SaveChangesAsync();

        await db.Database.ExecuteSqlRawAsync(UklidZkusebnichDat.Prikaz(serie.Slug));
        db.ChangeTracker.Clear();

        // Pryč: zkušební přihlášky, rozjížďky Jarního větru a co na nich viselo.
        Assert.False(await db.Prihlasky.AnyAsync(p => p.Id == pZkouska.Id || p.Id == pTest3.Id));
        Assert.False(await db.Rozjizdky.AnyAsync(r => r.ZavodId == jarni.Id));
        Assert.False(await db.Vysledky.AnyAsync(v => v.RozjizdkaId == r1.Id));
        Assert.False(await db.UkonyZaJizdy.AnyAsync(x => x.RozjizdkaId == r4.Id));
        Assert.False(await db.Ucasti.AnyAsync(x => x.Id == uZkouska.Id));
        Assert.False(await db.Lode.AnyAsync(l => l.Id == lodZkouska.Id));
        Assert.False(await db.Osoby.AnyAsync(o => o.Id == zkouska.Id));
        Assert.False(await db.Okna.AnyAsync(o => o.ZavodId == jarni.Id));

        var zavod = await db.Zavody.SingleAsync(z => z.Id == jarni.Id);
        Assert.Null(zavod.VysledkyUznanoV);
        Assert.Null(zavod.KonecDneV);
        Assert.Equal(StavZavodu.Vypsany, zavod.Stav);
        Assert.True(zavod.ProcesniDej);

        var stazena = await db.Smernice.SingleAsync(s => s.Id == smernice.Id);
        Assert.NotNull(stazena.StazenoV);
        Assert.True(await db.SouboryKeSmazani.AnyAsync(s => s.Klic == Vyveseni.Klic(smernice.Id)));

        // Zůstává: Relax s přihláškou i účastmi, test3 a Jarda kvůli jinému
        // ročníku, a druhá regata s rozjížďkou.
        Assert.True(await db.Prihlasky.AnyAsync(p => p.Id == pRelax.Id));
        Assert.Equal(2, await db.Ucasti.CountAsync(x => x.PrihlaskaId == pRelax.Id));
        Assert.True(await db.Lode.AnyAsync(l => l.Id == relax.Id));
        Assert.True(await db.Prihlasky.AnyAsync(p => p.Id == pTest3Jinde.Id));
        Assert.True(await db.Lode.AnyAsync(l => l.Id == test3.Id));
        Assert.True(await db.Osoby.AnyAsync(o => o.Id == jarda.Id));
        Assert.True(await db.Rozjizdky.AnyAsync(r => r.Id == rDalsi.Id));

        // Podruhé nic neudělá a nespadne.
        await db.Database.ExecuteSqlRawAsync(UklidZkusebnichDat.Prikaz(serie.Slug));
        Assert.True(await db.Prihlasky.AnyAsync(p => p.Id == pRelax.Id));
    }
}
