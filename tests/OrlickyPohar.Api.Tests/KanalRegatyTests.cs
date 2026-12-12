using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Kanál regaty rozbaluje server (12. 12. 2026): zpráva regaty dojde
/// telefonům účtů s lodí na regatě a posádce s účtem, aniž by se appka
/// k regatě hlásila. Ne lodím stejnojmenné regaty v jiném ročníku a ne
/// lodím se zrušenou účastí.
/// </summary>
public class KanalRegatyPravidlaTests
{
    [Fact]
    public void Odber_regaty_nese_rocnik_i_regatu()
    {
        Assert.Equal("zavod:2027/jarni-vitr", Odbery.Zavod("2027", "jarni-vitr"));
        Assert.Equal(("2027", "jarni-vitr"), Odbery.ZeZavodu("zavod:2027/jarni-vitr"));
        Assert.Null(Odbery.ZeZavodu("zavod:jarni-vitr"));
        Assert.Null(Odbery.ZeZavodu("serie:2027"));
    }
}

[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class KanalRegatyTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 8, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task Zprava_regaty_dojde_lodim_na_regate_a_jejich_posadce()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var znacka = Guid.NewGuid().ToString("N")[..10];

        Uzivatel Ucet(string jmeno) => new() { Id = Guid.NewGuid(), Zobrazovane = $"{jmeno} {znacka}" };
        var kapitan = Ucet("Kapitán");
        var clen = Ucet("Člen");
        var cizi = Ucet("Cizí");
        var jinde = Ucet("Jinde");
        var zrusena = Ucet("Zrušená");
        db.Uzivatele.AddRange(kapitan, clen, cizi, jinde, zrusena);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        await db.SaveChangesAsync();

        Lod NovaLod(string n) => new() { Nazev = $"{n} {znacka}", MajitelId = osoba.Id };
        var lod = NovaLod("Na regatě");
        var lodJinde = NovaLod("Jinde");
        var lodZrusena = NovaLod("Zrušená");
        db.Lode.AddRange(lod, lodJinde, lodZrusena);
        var serie = new Serie { Slug = $"kanal-{znacka}", Nazev = "Kanál", Rok = 2027 };
        var jina = new Serie { Slug = $"jina-{znacka}", Nazev = "Jiný", Rok = 2026 };
        db.Serie.AddRange(serie, jina);
        await db.SaveChangesAsync();

        var kat = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        var katJina = new Kategorie { SerieId = jina.Id, Nazev = "Race" };
        db.Kategorie.AddRange(kat, katJina);
        // Stejný slug regaty v obou ročnících.
        var regata = new Zavod { SerieId = serie.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr", Datum = new DateOnly(2027, 5, 15) };
        var regataJinde = new Zavod { SerieId = jina.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr", Datum = new DateOnly(2026, 5, 15) };
        db.Zavody.AddRange(regata, regataJinde);
        await db.SaveChangesAsync();

        var p = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kat.Id };
        var pZrusena = new Prihlaska { SerieId = serie.Id, LodId = lodZrusena.Id, KategorieId = kat.Id };
        var pJinde = new Prihlaska { SerieId = jina.Id, LodId = lodJinde.Id, KategorieId = katJina.Id };
        db.Prihlasky.AddRange(p, pZrusena, pJinde);
        await db.SaveChangesAsync();

        var ucast = new Ucast { ZavodId = regata.Id, PrihlaskaId = p.Id };
        db.Ucasti.AddRange(
            ucast,
            new Ucast { ZavodId = regata.Id, PrihlaskaId = pZrusena.Id, Stav = StavUcasti.Zrusena },
            new Ucast { ZavodId = regataJinde.Id, PrihlaskaId = pJinde.Id });
        db.VazbyKLodim.AddRange(
            new VazbaKLodi { LodId = lod.Id, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan, VzniklaV = Ted },
            new VazbaKLodi { LodId = lodJinde.Id, UzivatelId = jinde.Id, Role = RoleKLodi.Kapitan, VzniklaV = Ted },
            new VazbaKLodi { LodId = lodZrusena.Id, UzivatelId = zrusena.Id, Role = RoleKLodi.Kapitan, VzniklaV = Ted });
        await db.SaveChangesAsync();
        db.ClenovePosadky.Add(new ClenPosadky { UcastId = ucast.Id, Jmeno = "Člen", UzivatelId = clen.Id, ZapsanoV = Ted });

        string Token(string kdo) => $"ExponentPushToken[{kdo}-{znacka}]";
        Zarizeni Telefon(string kdo, Guid? ucet, string odbery = "") => new()
        {
            Token = Token(kdo), Odbery = odbery, UzivatelId = ucet, ZapsanoV = Ted, NaposledyV = Ted,
        };
        var odber = Odbery.Zavod(serie.Slug, "jarni-vitr");
        db.Zarizeni.AddRange(
            Telefon("kapitan", kapitan.Id),
            Telefon("clen", clen.Id),
            Telefon("cizi", cizi.Id),
            Telefon("jinde", jinde.Id),
            Telefon("zrusena", zrusena.Id),
            Telefon("sleduje", null, odber));
        await db.SaveChangesAsync();

        var tokeny = await new UpozorneniSprava(db, new ZastavenyCas(Ted)).TokenyAsync(odber, default);

        Assert.Equal(
            new[] { "clen", "kapitan", "sleduje" }.Select(Token).Order(),
            tokeny.Order());
    }
}
