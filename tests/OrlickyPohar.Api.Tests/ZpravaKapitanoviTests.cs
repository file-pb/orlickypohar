using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Pravidla zprávy kapitánovi — které přechody posílají a co v textu stojí.
/// Bez databáze.
/// </summary>
public class ZpravaKapitanoviPravidlaTests
{
    [Theory]
    [InlineData(StavUcasti.Pozadavek, StavUcasti.Prihlasena, true)]
    [InlineData(StavUcasti.KDoplneni, StavUcasti.Prihlasena, true)]
    [InlineData(StavUcasti.Odmitnuta, StavUcasti.Prihlasena, true)]
    [InlineData(StavUcasti.Pozadavek, StavUcasti.Potvrzena, true)]
    [InlineData(StavUcasti.Pozadavek, StavUcasti.KDoplneni, true)]
    [InlineData(StavUcasti.Pozadavek, StavUcasti.Odmitnuta, true)]
    [InlineData(StavUcasti.Prihlasena, StavUcasti.Odmitnuta, true)]
    // Prezence zapsané lodi ani návrat odhlášené kapitánovi nic neříká.
    [InlineData(StavUcasti.Prihlasena, StavUcasti.Potvrzena, false)]
    [InlineData(StavUcasti.Zrusena, StavUcasti.Prihlasena, false)]
    [InlineData(StavUcasti.Prihlasena, StavUcasti.Zrusena, false)]
    [InlineData(StavUcasti.KDoplneni, StavUcasti.KDoplneni, false)]
    public void PosilaJenPriRozhodnutiOPrihlasce(StavUcasti ze, StavUcasti na, bool posila) =>
        Assert.Equal(posila, ZpravaKapitanovi.Posila(ze, na));

    [Fact]
    public void DuvodJdeSVracenimIOdmitnutim()
    {
        Assert.Equal("Přihlášku lodi Bóra je potřeba doplnit: chybí číslo plachty",
            ZpravaKapitanovi.Text(StavUcasti.Pozadavek, StavUcasti.KDoplneni, "Bóra", " chybí číslo plachty "));
        Assert.Equal("Přihláška lodi Bóra nebyla přijata: není v poháru",
            ZpravaKapitanovi.Text(StavUcasti.Pozadavek, StavUcasti.Odmitnuta, "Bóra", "není v poháru"));
        Assert.Equal("Bóra je zapsaná na regatu.",
            ZpravaKapitanovi.Text(StavUcasti.Pozadavek, StavUcasti.Prihlasena, "Bóra", null));
    }

    [Theory]
    [InlineData("kapitan@example.cz", "kapitan@example.cz")]
    [InlineData(" kapitan@example.cz ", "kapitan@example.cz")]
    [InlineData("kapitan", null)]
    [InlineData("kapitan@", null)]
    [InlineData("a@b@c.cz", null)]
    [InlineData("kapi tan@example.cz", null)]
    [InlineData("kapitan@example.", null)]
    [InlineData(null, null)]
    public void AdresaJenTaKteraJeAdresou(string? vstup, string? vystup) =>
        Assert.Equal(vystup, ZpravaKapitanovi.Adresa(vstup));
}

/// <summary>
/// Zpráva kapitánovi proti reálnému PostgreSQL: <b>úkol v outboxu vznikne
/// spolu se změnou stavu</b>, a push najde telefon přes účet, ne přes
/// veřejný odběr.
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ZpravaKapitanoviTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 1, 10, 0, 0, TimeSpan.Zero);

    private sealed record Regata(
        int ZavodId, int PrihlaskaId, int UcastId, Guid Kapitan, string Email, string Lod, string Cesta);

    /// <summary>
    /// Regata v budoucnu a loď, jejíž kapitán poslal požadavek ze svého
    /// účtu. Každý test má vlastní ročník — databázi sdílí celá kolekce.
    /// </summary>
    private static async Task<Regata> RegataAsync(AppDbContext db)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"zprava-{znacka}", Nazev = "Zpráva", Rok = 2027 };
        db.Serie.Add(serie);
        var majitel = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(majitel);
        var kapitan = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Kapitán {znacka}", ZalozenV = Ted };
        db.Uzivatele.Add(kapitan);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        db.Kategorie.Add(kategorie);
        var lod = new Lod { Nazev = $"Bóra {znacka}", MajitelId = majitel.Id };
        db.Lode.Add(lod);
        var zavod = new Zavod
        {
            SerieId = serie.Id,
            Slug = $"regata-{znacka}",
            Nazev = "Zprávová regata",
            Datum = new DateOnly(2099, 6, 1),
            Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        db.VazbyKLodim.Add(new VazbaKLodi
        {
            LodId = lod.Id, UzivatelId = kapitan.Id, Role = RoleKLodi.Kapitan, VzniklaV = Ted,
        });
        var prihlaska = new Prihlaska
        {
            SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id, Stav = StavPrihlasky.Schvalena,
        };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();

        var email = $"kapitan-{znacka}@example.cz";
        var ucast = new Ucast
        {
            ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id, Stav = StavUcasti.Pozadavek, KontaktEmail = email,
        };
        ucast.Zmeny.Add(new ZmenaUcasti { Na = StavUcasti.Pozadavek, Kdy = Ted, UzivatelId = kapitan.Id });
        db.Ucasti.Add(ucast);
        await db.SaveChangesAsync();

        return new Regata(zavod.Id, prihlaska.Id, ucast.Id, kapitan.Id, email, lod.Nazev,
            $"/serie/{serie.Slug}/zavody/{zavod.Slug}");
    }

    private static Task<List<Odeslani>> UkolyAsync(AppDbContext db, Regata r) =>
        db.Odeslani.AsNoTracking()
            .Where(o => o.Odber == Odbery.Ucet(r.Kapitan) || o.Odber == r.Email)
            .OrderBy(o => o.Druh)
            .ToListAsync();

    [Fact]
    public async Task VraceniKDoplneniZaradiPushIEmailSDuvodem()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var r = await RegataAsync(db);

        // Telefon kapitána, přiřazený k jeho účtu — jak ho zapíše PUT /zarizeni s klíčem.
        var upozorneni = new UpozorneniSprava(db, new ZastavenyCas(Ted));
        var token = $"ExponentPushToken[{Guid.NewGuid():N}]";
        Assert.Null(await upozorneni.ZapisZarizeniAsync(
            token, PlatformaZarizeni.Ios, [], default, uzivatelId: r.Kapitan));

        var sprava = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();
        var (lod, chyba) = await sprava.PrepniAsync(
            r.ZavodId, r.PrihlaskaId, StavUcasti.KDoplneni, default, duvod: "Chybí číslo plachty.");
        Assert.Null(chyba);
        Assert.Equal(StavUcasti.KDoplneni, lod!.Stav);

        // Změna stavu i oba úkoly jsou v databázi — z čerstvého kontextu.
        await using var cteni = fixture.Services.CreateAsyncScope();
        var db2 = cteni.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(StavUcasti.KDoplneni, (await db2.Ucasti.FindAsync(r.UcastId))!.Stav);

        var ukoly = await UkolyAsync(db2, r);
        Assert.Equal(2, ukoly.Count);
        var push = ukoly[0];
        var mail = ukoly[1];
        var text = $"Přihlášku lodi {r.Lod} je potřeba doplnit: Chybí číslo plachty.";

        Assert.Equal(DruhOdeslani.Push, push.Druh);
        Assert.Equal(text, push.Text);
        Assert.Equal(r.Cesta, push.Cesta);
        Assert.Contains(token, await new UpozorneniSprava(db2, new ZastavenyCas(Ted)).TokenyAsync(push.Odber, default));

        Assert.Equal(DruhOdeslani.Email, mail.Druh);
        Assert.Equal(text, mail.Text);
        Assert.Contains(r.Lod, mail.Titulek);

        // API-3: push nese ročník, regatu a loď vedle cesty; mail vede na
        // řádek regaty v kalendáři ročníku.
        var casti = r.Cesta.Split('/');
        var (serie, zavod) = (casti[2], casti[4]);
        var lodId = (await db2.Prihlasky.FindAsync(r.PrihlaskaId))!.LodId;
        var data = ExpoPush.Data(push.Cesta, push.Data)!;
        Assert.Equal(r.Cesta, data["cesta"]);
        Assert.Equal(serie, data["serie"]);
        Assert.Equal(zavod, data["zavod"]);
        Assert.Equal(lodId.ToString(), data["lod"]);
        Assert.Equal($"/serie/{serie}#regata-{zavod}", mail.Cesta);
        Assert.Null(mail.Data);
    }

    [Fact]
    public async Task OdmitnutiBezDuvoduNeulozStavAniZpravu()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var r = await RegataAsync(db);

        var sprava = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();
        var (_, chyba) = await sprava.PrepniAsync(r.ZavodId, r.PrihlaskaId, StavUcasti.Odmitnuta, default);
        Assert.NotNull(chyba);

        await using var cteni = fixture.Services.CreateAsyncScope();
        var db2 = cteni.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(StavUcasti.Pozadavek, (await db2.Ucasti.FindAsync(r.UcastId))!.Stav);
        Assert.Empty(await UkolyAsync(db2, r));
    }

    [Fact]
    public async Task ZapsaniPosleZpravuJednou()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var r = await RegataAsync(db);

        var sprava = scope.ServiceProvider.GetRequiredService<PrihlaskySprava>();
        // Čekající přihlášku zapisuje rozhodčí (PL8); pořadatel jen se
        // zapnutým přepínačem regaty.
        Assert.Null((await sprava.PrepniAsync(r.ZavodId, r.PrihlaskaId, StavUcasti.Prihlasena, default,
            role: Prihlasky.Kdo.Rozhodci)).Chyba);
        // Prezence už kapitánovi nic nového neříká.
        Assert.Null((await sprava.PrepniAsync(r.ZavodId, r.PrihlaskaId, StavUcasti.Potvrzena, default,
            role: Prihlasky.Kdo.Rozhodci)).Chyba);

        await using var cteni = fixture.Services.CreateAsyncScope();
        var ukoly = await UkolyAsync(cteni.ServiceProvider.GetRequiredService<AppDbContext>(), r);
        Assert.Equal(2, ukoly.Count);
        Assert.All(ukoly, u => Assert.Equal($"{r.Lod} je zapsaná na regatu.", u.Text));
    }

    [Fact]
    public async Task RegistraceBezIdentityOdpojiTelefonOdUctu()
    {
        await using var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var r = await RegataAsync(db);
        var upozorneni = new UpozorneniSprava(db, new ZastavenyCas(Ted));
        var token = $"ExponentPushToken[{Guid.NewGuid():N}]";

        Assert.Null(await upozorneni.ZapisZarizeniAsync(token, PlatformaZarizeni.Android, [], default,
            uzivatelId: r.Kapitan));
        Assert.Contains(token, await upozorneni.TokenyAsync(Odbery.Ucet(r.Kapitan), default));

        Assert.Null(await upozorneni.ZapisZarizeniAsync(token, PlatformaZarizeni.Android, [], default));
        Assert.DoesNotContain(token, await upozorneni.TokenyAsync(Odbery.Ucet(r.Kapitan), default));
    }

    [Fact]
    public void OdberUctuNejdeZapsatZRegistrace() =>
        Assert.NotNull(Odbery.ProcNejdeZapsat(
            $"ExponentPushToken[{Guid.NewGuid():N}]", [Odbery.Ucet(Guid.NewGuid())]));
}
