using System.Text.RegularExpressions;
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
/// Tabulka zpráv navenek (konzilium rozhodci-2, P3; Filip 11. 12. 2026).
/// Texty žijí v <see cref="Zpravy"/> a nikde jinde.
/// </summary>
public class ZpravyPravidlaTests
{
    /// <summary>
    /// Data pushe (API-3): cesta zůstává, přidaná pole jdou vedle ní,
    /// a <c>cesta</c> z dat starou cestu nepřebije.
    /// </summary>
    [Fact]
    public void Data_pushe_nesou_cestu_i_pridana_pole()
    {
        Assert.Null(ExpoPush.Data(null, null));
        Assert.Equal(new Dictionary<string, string> { ["cesta"] = "/x" }, ExpoPush.Data("/x", null));
        var data = ExpoPush.Data("/x", """{"serie":"2027","lod":"5","cesta":"/jinam"}""")!;
        Assert.Equal("/x", data["cesta"]);
        Assert.Equal("2027", data["serie"]);
        Assert.Equal("5", data["lod"]);
        Assert.Equal(new Dictionary<string, string> { ["cesta"] = "/x" }, ExpoPush.Data("/x", "rozbité"));
    }

    private static readonly DateTimeOffset Jedenact30 = new(2027, 5, 15, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public void Cas_je_absolutni_v_Praze()
    {
        Assert.Equal("1. rozjížďka odložena, nový start 11:30.", Zpravy.Odklad(1, Jedenact30));
        Assert.Equal("První vyzývací znamení v 11:30 místo 11:00.",
            Zpravy.PrvniZnameni(Jedenact30, Jedenact30.AddMinutes(-30)));
    }

    public static TheoryData<string> VsechnyTexty() => new()
    {
        Zpravy.Odklad(1, null), Zpravy.Odklad(1, Jedenact30),
        Zpravy.Odvolani(2, null), Zpravy.Odvolani(2, Jedenact30),
        Zpravy.OpakovacDolu(2, null), Zpravy.OpakovacDolu(2, Jedenact30),
        Zpravy.DnesUzNe(DuvodKonceDne.NedostatekVetru, false), Zpravy.DnesUzNe(null, true),
        Zpravy.ZrusenaRozjizdka(3, "Posunutá návětrná."),
        Zpravy.Pokyn(1, RozsahPokynu.Rozjizdka, "Úsek 3 se jede bez branky"),
        Zpravy.Pokyn(1, RozsahPokynu.Den, "Vlajka Y: záchranné vesty na sebe."),
        Zpravy.PrvniZnameni(Jedenact30, Jedenact30.AddMinutes(-30)),
        Zpravy.Zkraceni(3, "Návětrná 1"), Zpravy.ZkraceniZruseno(3),
        Zpravy.Smernice(2, null), Zpravy.Smernice(3, "Posunutý start"),
        Zpravy.UznaniPrvni, Zpravy.UznaniZnovu,
        Zpravy.Presun(DruhZastavky.Pohar, "Jarní vítr", "22. 5. 2027", "Vysoká voda"),
        Zpravy.Zrusena(DruhZastavky.Pohar, "Jarní vítr"),
    };

    /// <summary>Kapitán zná rozhodčího, ne komisi — a žádná zpráva nesmí slíbit další.</summary>
    [Theory]
    [MemberData(nameof(VsechnyTexty))]
    public void Text_nemluvi_o_komisi_a_nic_neslibuje(string text)
    {
        Assert.DoesNotContain("komise", text, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("oznámí", text, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("..", text);
        Assert.EndsWith(".", text);
    }

    /// <summary>
    /// Žádná zpráva o regatě nesmí mít text mimo katalog. Výjimky mají
    /// vlastní slovník: radar (<c>Pocasi</c>) a zpráva kapitánovi
    /// o přihlášce (<c>ZpravaKapitanovi</c>).
    /// </summary>
    [Fact]
    public void Kazde_zarazeni_zpravy_bere_text_z_katalogu()
    {
        var koren = new DirectoryInfo(AppContext.BaseDirectory);
        while (koren is not null && !Directory.Exists(Path.Combine(koren.FullName, "src", "OrlickyPohar.Api")))
            koren = koren.Parent;
        Assert.NotNull(koren);
        var features = Path.Combine(koren!.FullName, "src", "OrlickyPohar.Api", "Features");
        string[] vyjimky = ["Upozorneni/UpozorneniSprava.cs", "Pocasi/HlidaniDesteUloha.cs", "Zavody/PrihlaskySprava.cs"];

        var mimo = new List<string>();
        // `Uklid.Zarad(db, …)` je fronta mazání souborů, ne zpráva.
        var volani = new Regex(@"\.(Zarad|ZaradEmail|ZaradRegateAsync|ZaradMailKapitanumAsync)\((?!db\b)");
        var pocet = 0;
        foreach (var soubor in Directory.EnumerateFiles(features, "*.cs", SearchOption.AllDirectories))
        {
            var rel = Path.GetRelativePath(features, soubor).Replace('\\', '/');
            if (vyjimky.Contains(rel)) continue;
            var text = File.ReadAllText(soubor);
            foreach (Match m in volani.Matches(text))
            {
                pocet++;
                var konec = text.IndexOf(");", m.Index, StringComparison.Ordinal);
                var prikaz = text[m.Index..konec];
                if (!prikaz.Contains("Zpravy.", StringComparison.Ordinal)) mimo.Add($"{rel}: {prikaz[..Math.Min(80, prikaz.Length)]}");
            }
        }

        Assert.Empty(mimo);
        // Pojistka, že test vůbec něco našel (odklad, uznání, přesun, zrušení…).
        Assert.True(pocet >= 8, $"Našlo se jen {pocet} zařazení zpráv.");
    }
}

[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class ZpravyTests(PostgresFixture fixture)
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 1, 8, 0, 0, TimeSpan.Zero);

    private record Pole(AppDbContext Db, Serie Serie, Zavod Zavod, Rozjizdka Rozjizdka, Guid Kdo);

    private async Task<Pole> PoleAsync(string adresa)
    {
        var scope = fixture.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var klic = Guid.NewGuid().ToString("N")[..8];
        var serie = new Serie { Slug = $"zpravy-{klic}", Nazev = "Zprávy", Rok = 2027 };
        var osoba = new Osoba { Jmeno = "Kormidelník", Prijmeni = klic };
        var kdo = new Uzivatel { Id = Guid.CreateVersion7(), Zobrazovane = "Rozhodčí", ZalozenV = Ted };
        db.AddRange(serie, osoba, kdo);
        await db.SaveChangesAsync();
        var lod = new Lod { Nazev = $"Loď {klic}", MajitelId = osoba.Id };
        var kat = new Kategorie { SerieId = serie.Id, Nazev = "Race" };
        var zavod = new Zavod
        {
            SerieId = serie.Id, Slug = "jarni-vitr", Nazev = "Jarní vítr", Datum = new DateOnly(2027, 5, 15),
            Stav = StavZavodu.Vypsany, PrvniVyzyvaciZnameni = new DateTimeOffset(2027, 5, 15, 8, 0, 0, TimeSpan.Zero),
        };
        db.AddRange(lod, kat, zavod);
        await db.SaveChangesAsync();
        var prihlaska = new Prihlaska { SerieId = serie.Id, LodId = lod.Id, KategorieId = kat.Id };
        db.Add(prihlaska);
        await db.SaveChangesAsync();
        var rozjizdka = new Rozjizdka { ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Probiha };
        db.AddRange(rozjizdka,
            new Ucast { ZavodId = zavod.Id, PrihlaskaId = prihlaska.Id, KontaktEmail = adresa, KormidelnikId = osoba.Id });
        await db.SaveChangesAsync();
        return new Pole(db, serie, zavod, rozjizdka, kdo.Id);
    }

    private static Task<List<Odeslani>> FrontaAsync(Pole p) => p.Db.Odeslani
        .Where(o => o.Odber == Odbery.Zavod(p.Serie.Slug, "jarni-vitr") || o.Odber == Odbery.Serie(p.Serie.Slug)
                    || (o.Cesta != null && o.Cesta.StartsWith($"/serie/{p.Serie.Slug}/")))
        .ToListAsync();

    [Fact]
    public async Task Pokyn_jde_pushem_lodim_na_regate()
    {
        var p = await PoleAsync($"pokyn-{Guid.NewGuid():N}@example.test");
        var chyba = await new UkonyZaJizdySprava(p.Db, new ZastavenyCas(Ted)).VyhlasAsync(p.Zavod.Id, 1,
            new UkonVstup(DruhUkonu.Pokyn, null, Poznamka: "Bez spinakrů", Rozsah: RozsahPokynu.Den), p.Kdo, default);
        Assert.Null(chyba);

        var zprava = Assert.Single(await FrontaAsync(p));
        Assert.Equal(Odbery.Zavod(p.Serie.Slug, "jarni-vitr"), zprava.Odber);
        Assert.Equal("Jarní vítr", zprava.Titulek);
        Assert.Equal("Pokyn na celý den: Bez spinakrů.", zprava.Text);
    }

    [Fact]
    public async Task Zrusena_regata_jde_pushem_i_mailem_kapitanovi()
    {
        var adresa = $"zruseni-{Guid.NewGuid():N}@example.test";
        var p = await PoleAsync(adresa);
        Assert.Null(await new KalendarSprava(p.Db, new ZastavenyCas(Ted)).PrepniStavAsync(p.Zavod, StavZavodu.Zruseny, default));

        var fronta = await FrontaAsync(p);
        Assert.Equal(2, fronta.Count);
        Assert.Contains(fronta, o => o.Odber == Odbery.Serie(p.Serie.Slug) && o.Text == "Regata Jarní vítr se nekoná.");
        Assert.Contains(fronta, o => o.Druh == DruhOdeslani.Email && o.Odber == adresa
                                     && o.Titulek == "Jarní vítr: nekoná se");
    }

    [Fact]
    public async Task Posun_prvniho_znameni_jde_pushem_ale_prvni_zadani_ne()
    {
        var p = await PoleAsync($"posun-{Guid.NewGuid():N}@example.test");
        var kalendar = new KalendarSprava(p.Db, new ZastavenyCas(Ted));
        Assert.Null(await kalendar.VypsaniAsync(p.Zavod, new VypsaniKolonkyVstup(
            PrvniVyzyvaciZnameni: new DateTimeOffset(2027, 5, 15, 8, 30, 0, TimeSpan.Zero)), default));

        var zprava = Assert.Single(await FrontaAsync(p));
        Assert.Equal("První vyzývací znamení v 10:30 místo 10:00.", zprava.Text);

        // Stejný čas znovu nic nepošle.
        Assert.Null(await kalendar.VypsaniAsync(p.Zavod, new VypsaniKolonkyVstup(
            PrvniVyzyvaciZnameni: new DateTimeOffset(2027, 5, 15, 8, 30, 0, TimeSpan.Zero)), default));
        Assert.Single(await FrontaAsync(p));
    }
}
