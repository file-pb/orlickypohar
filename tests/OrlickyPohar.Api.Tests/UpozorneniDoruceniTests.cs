using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Lode;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Upozorneni;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Spojení obou konců upozornění: <b>hlásí se telefon na tentýž odběr, na
/// jaký server posílá?</b>
/// <para>
/// Proč to má vlastní soubor: <c>UpozorneniTests</c> zkouší `Odbery` —
/// tvar položky, meze, duplicity — a všechno v něm procházelo, zatímco
/// zpráva nedošla nikomu. Server zařazoval na `zavod:&lt;slug&gt;`, appka se
/// hlásila na `serie:&lt;slug&gt;`, a protože se odběr hledá jako celá
/// položka, nesešly se (změřeno 26. 10. 2026). Byla to kontrola, která
/// měřila nástroj místo světa: pomocné funkce fungovaly, řetěz ne.
/// </para>
/// <para>
/// Tenhle test jde proto odjinud: zapíše zařízení přesně tak, jak ho zapisuje
/// appka, uzná regatu a ptá se, jestli je token mezi příjemci zařazeného
/// úkolu. Kdyby se kterýkoliv konec zase přejmenoval, spadne.
/// </para>
/// <para>
/// <b>Uznání, ne publikace rozjížďky</b>: od revize průchodů (Z2,
/// 6. 12. 2026) je push výsledků jediný, při uznání. Publikace s pushem
/// po rozjížďce zmizela.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class UpozorneniDoruceniTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 15, 16, 0, 0, TimeSpan.Zero);

    /// <summary>Token v tom tvaru, jaký vydává Expo — jiný `Odbery` nepustí.</summary>
    private static string Token() => $"ExponentPushToken[{Guid.NewGuid():N}]";

    private (AppDbContext Db, UpozorneniSprava Upozorneni, UznaniSprava Uznani) Sluzby()
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return (db, new UpozorneniSprava(db, new ZastavenyCas(Ted)), new UznaniSprava(db, new ZastavenyCas(Ted)));
    }

    /// <summary>
    /// Regata ze včerejška s jednou dojetou rozjížďkou a lodí v cíli, takže
    /// skončila a lhůta uplynula — uznat jde hned. K tomu rozhodčí.
    /// </summary>
    private static async Task<(string SerieSlug, int ZavodId, Guid Rozhodci)> RegataAsync(AppDbContext db)
    {
        var znacka = Guid.NewGuid().ToString("N")[..8];

        var serie = new Serie { Slug = $"odbery-{znacka}", Nazev = "Odběrová série", Rok = 2027 };
        db.Serie.Add(serie);
        var osoba = new Osoba { Jmeno = "Majitel", Prijmeni = znacka };
        db.Osoby.Add(osoba);
        var rozhodci = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = $"Rozhodčí {znacka}", ZalozenV = Ted };
        db.Uzivatele.Add(rozhodci);
        await db.SaveChangesAsync();

        var kategorie = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        db.Kategorie.Add(kategorie);
        var lod = new Lod { Nazev = $"Alfa {znacka}", MajitelId = osoba.Id };
        db.Lode.Add(lod);
        var zavod = new Zavod
        {
            SerieId = serie.Id,
            Slug = $"regata-{znacka}",
            Nazev = "Odběrová regata",
            Datum = new DateOnly(2027, 5, 14),
            Stav = StavZavodu.Vypsany,
        };
        db.Zavody.Add(zavod);
        await db.SaveChangesAsync();

        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kategorie.Id };
        db.Prihlasky.Add(prihlaska);
        await db.SaveChangesAsync();
        var ucast = new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id };
        db.Ucasti.Add(ucast);

        var rozjizdka = new Rozjizdka
        {
            ZavodId = zavod.Id,
            Cislo = 1,
            Stav = StavRozjizdky.Dokoncena,
            StartV = Ted.AddDays(-1).AddHours(-2),
        };
        db.Rozjizdky.Add(rozjizdka);
        await db.SaveChangesAsync();
        db.Vysledky.Add(new Vysledek
        {
            RozjizdkaId = rozjizdka.Id, UcastId = ucast.Id, PoradiVCili = 1, DojezdV = Ted.AddDays(-1),
        });
        await db.SaveChangesAsync();

        return (serie.Slug, zavod.Id, rozhodci.Id);
    }

    private static async Task<VysledekUznani> UznejAsync(
        UznaniSprava uznani, UpozorneniSprava upozorneni, int zavodId, Guid kdo)
    {
        var otisk = (await uznani.PrehledAsync(zavodId, true, default)).Otisk;
        return await uznani.UznejAsync(zavodId, kdo, new UznaniVstup(otisk), upozorneni, default);
    }

    [Fact]
    public async Task TelefonPrihlasenyKRocnikuDostaneVysledky()
    {
        var (db, upozorneni, uznani) = Sluzby();
        var (serieSlug, zavodId, rozhodci) = await RegataAsync(db);

        // Přesně to, co posílá `app/src/lib/upozorneni.ts`.
        var token = Token();
        Assert.Null(await upozorneni.ZapisZarizeniAsync(
            token, PlatformaZarizeni.Android, [Odbery.Serie(serieSlug)], default));

        Assert.Null((await UznejAsync(uznani, upozorneni, zavodId, rozhodci)).Chyba);

        var ukol = Assert.Single(
            await upozorneni.CekajiciAsync(default), u => u.Odber == Odbery.Serie(serieSlug));

        // Jádro věci: adresát úkolu a odběr telefonu musí být tentýž řetězec.
        var prijemci = await upozorneni.TokenyAsync(ukol.Odber, default);
        Assert.Contains(token, prijemci);
        Assert.Equal(Uznani.PushPrvni, ukol.Text);
    }

    /// <summary>
    /// Cizí ročník zprávu nedostane. Bez tohohle by test výš prošel
    /// i tehdy, kdyby se posílalo všem.
    /// </summary>
    [Fact]
    public async Task TelefonUJinehoRocnikuNicNedostane()
    {
        var (db, upozorneni, uznani) = Sluzby();
        var (serieSlug, zavodId, rozhodci) = await RegataAsync(db);

        var cizi = Token();
        Assert.Null(await upozorneni.ZapisZarizeniAsync(
            cizi, PlatformaZarizeni.Ios, [Odbery.Serie($"jiny-{Guid.NewGuid():N}")], default));

        Assert.Null((await UznejAsync(uznani, upozorneni, zavodId, rozhodci)).Chyba);

        var ukol = Assert.Single(
            await upozorneni.CekajiciAsync(default), u => u.Odber == Odbery.Serie(serieSlug));
        Assert.DoesNotContain(cizi, await upozorneni.TokenyAsync(ukol.Odber, default));
    }

    /// <summary>
    /// Druhé uznání téže regaty zprávu nezařadí — jinak by „výsledky jsou
    /// uznané" přišlo podruhé.
    /// </summary>
    [Fact]
    public async Task OpakovaneUznaniNeposilaDvakrat()
    {
        var (db, upozorneni, uznani) = Sluzby();
        var (serieSlug, zavodId, rozhodci) = await RegataAsync(db);

        Assert.Null((await UznejAsync(uznani, upozorneni, zavodId, rozhodci)).Chyba);
        Assert.True((await UznejAsync(uznani, upozorneni, zavodId, rozhodci)).Konflikt);

        Assert.Single(
            await upozorneni.CekajiciAsync(default), u => u.Odber == Odbery.Serie(serieSlug));
    }
}
