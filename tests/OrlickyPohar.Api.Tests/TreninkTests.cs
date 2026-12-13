using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrlickyPohar.Api.Data;
using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Serial;
using OrlickyPohar.Api.Features.Trenink;
using OrlickyPohar.Api.Features.Zavody;
using OrlickyPohar.Api.Features.Zpravy;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Trénovací ročník proti reálnému PostgreSQL.
/// <para>
/// <b>Proč integrační a ne čistý test.</b> Nulování stojí na tom, že smazání
/// ročníku vezme s sebou všechno, co na něm viselo — a to je vlastnost cizích
/// klíčů v databázi, ne kódu. Falešná databáze by kaskády neověřila a chyba
/// by se ukázala až první noc na produkci, kdy by úloha spadla na omezení
/// cizího klíče a trénink by zůstal zanesený.
/// </para>
/// </summary>
[Trait("Category", "Integracni")]
[Collection(PostgresCollection.Name)]
public class TreninkTests(PostgresFixture fixture)
{
    private static readonly DateOnly Dnes = new(2027, 5, 15);

    private AppDbContext Db(IServiceScope scope) =>
        scope.ServiceProvider.GetRequiredService<AppDbContext>();

    [Fact]
    public async Task Nulovani_zalozi_rocnik_a_druhy_beh_nic_nezdvoji()
    {
        using var scope = fixture.Services.CreateScope();
        var db = Db(scope);

        await NulovaniTreninku.NulujAsync(db, Dnes, default);
        db.ChangeTracker.Clear();
        await NulovaniTreninku.NulujAsync(db, Dnes, default);
        db.ChangeTracker.Clear();

        var serie = await db.Serie
            .SingleAsync(s => s.Slug == TreninkovaRegata.Slug);
        Assert.True(serie.Trenink);
        Assert.True(serie.Publikovano);

        var zavody = await db.Zavody.Where(z => z.SerieId == serie.Id)
            .ToListAsync();
        var zavod = Assert.Single(zavody);
        Assert.Equal(TreninkovaRegata.SlugRegaty, zavod.Slug);
        Assert.Equal(Dnes, zavod.Datum);
        Assert.Equal(StavZavodu.Vypsany, zavod.Stav);

        Assert.Equal(8, await db.Prihlasky.CountAsync(p => p.SerieId == serie.Id,
            default));
        Assert.Equal(0, await db.Rozjizdky.CountAsync(r => r.ZavodId == zavod.Id,
            default));
    }

    /// <summary>
    /// Den regaty nechává po sobě i řádky, které import nevede — zprávy,
    /// rozjížďky, účasti. Nulování je musí vzít s sebou, jinak se trénink
    /// po pár dnech zanese a nikdo si toho nevšimne, dokud se v něm nedá
    /// hnout.
    /// </summary>
    [Fact]
    public async Task Nulovani_smaze_i_to_co_import_nevede()
    {
        using var scope = fixture.Services.CreateScope();
        var db = Db(scope);

        await NulovaniTreninku.NulujAsync(db, Dnes, default);
        db.ChangeTracker.Clear();

        var zavod = await db.Zavody
            .SingleAsync(z => z.Slug == TreninkovaRegaty());
        db.Rozjizdky.Add(new Rozjizdka { ZavodId = zavod.Id, Cislo = 1, Stav = StavRozjizdky.Planovana });
        db.Zpravy.Add(new ZpravaRegaty
        {
            ZavodId = zavod.Id,
            Text = "Trénink: start se odkládá",
            VydanoV = DateTimeOffset.UtcNow,
            Druh = DruhZpravy.Program,
        });
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        await NulovaniTreninku.NulujAsync(db, Dnes, default);
        db.ChangeTracker.Clear();

        var novy = await db.Zavody
            .SingleAsync(z => z.Slug == TreninkovaRegaty());
        Assert.Equal(0, await db.Rozjizdky.CountAsync(r => r.ZavodId == novy.Id,
            default));
        Assert.Equal(0, await db.Zpravy.CountAsync(z => z.ZavodId == novy.Id,
            default));
    }

    /// <summary>
    /// Pojistka: nuluje se jen ročník s příznakem. Bez téhle věty by překlep
    /// ve slugu nebo ročník založený ručně pod toutéž adresou zmizel i s
    /// ostrými daty.
    /// </summary>
    [Fact]
    public async Task Nulovani_odmitne_rocnik_bez_priznaku()
    {
        using var scope = fixture.Services.CreateScope();
        var db = Db(scope);

        await NulovaniTreninku.NulujAsync(db, Dnes, default);
        db.ChangeTracker.Clear();

        var serie = await db.Serie
            .SingleAsync(s => s.Slug == TreninkovaRegata.Slug);
        serie.Trenink = false;
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            NulovaniTreninku.NulujAsync(db, Dnes, default));
        db.ChangeTracker.Clear();

        var porad = await db.Serie
            .SingleAsync(s => s.Slug == TreninkovaRegata.Slug);
        Assert.False(porad.Trenink);

        // Ať další test nestojí na ročníku bez příznaku.
        porad.Trenink = true;
        await db.SaveChangesAsync();
    }

    /// <summary>
    /// Trénink je publikovaný (jinak by nešla pustit jeho tabule), ale do
    /// seznamu ročníků nepatří — ten vede kalendář i rozcestník tabule.
    /// </summary>
    [Fact]
    public async Task Seznam_rocniku_trenink_nevypisuje_ale_adresa_ho_otevre()
    {
        using (var scope = fixture.Services.CreateScope())
        {
            await NulovaniTreninku.NulujAsync(Db(scope), Dnes, default);
        }

        var klient = fixture.CreateClient();
        var seznam = await klient.GetFromJsonAsync<List<SerieShrnutiDto>>(
            "/serie");
        Assert.DoesNotContain(seznam!, s => s.Slug == TreninkovaRegata.Slug);

        var detail = await klient.GetAsync(
            $"/serie/{TreninkovaRegata.Slug}");
        Assert.Equal(HttpStatusCode.OK, detail.StatusCode);

        // Správa ho naopak vypsat potřebuje — kdo má roli na celý web,
        // bere seznam ročníků odtud.
        var sTreninkem = await klient.GetFromJsonAsync<List<SerieShrnutiDto>>("/serie?trenink=true");
        Assert.Contains(sTreninkem!, s => s.Slug == TreninkovaRegata.Slug);
    }

    /// <summary>
    /// Oprávnění ke cvičnému ročníku visí na ročníku, který nulování maže.
    /// Kdyby šla s ním, byl by trénink po první noci pro správce zavřený
    /// a nikdo by nevěděl proč.
    /// </summary>
    [Fact]
    public async Task Nulovani_prenese_opravneni_na_novy_rocnik()
    {
        using var scope = fixture.Services.CreateScope();
        var db = Db(scope);

        await NulovaniTreninku.NulujAsync(db, Dnes, default);
        db.ChangeTracker.Clear();

        var serie = await db.Serie.SingleAsync(s => s.Slug == TreninkovaRegata.Slug);
        var zavod = await db.Zavody.SingleAsync(z => z.SerieId == serie.Id);
        var kdo = new Uzivatel { Id = Guid.NewGuid(), Zobrazovane = "Trénující rozhodčí" };
        db.Uzivatele.Add(kdo);
        db.Opravneni.Add(new Opravneni
        {
            UzivatelId = kdo.Id, Role = Role.Spravce,
            SerieId = serie.Id, UdelenoV = DateTimeOffset.UtcNow,
        });
        db.Opravneni.Add(new Opravneni
        {
            UzivatelId = kdo.Id, Role = Role.Rozhodci,
            SerieId = serie.Id, ZavodId = zavod.Id, UdelenoV = DateTimeOffset.UtcNow,
        });
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        var vysledek = await NulovaniTreninku.NulujAsync(db, Dnes, default);
        db.ChangeTracker.Clear();
        Assert.Equal(2, vysledek.Opravneni);

        var novaSerie = await db.Serie.SingleAsync(s => s.Slug == TreninkovaRegata.Slug);
        var novaRegata = await db.Zavody.SingleAsync(z => z.SerieId == novaSerie.Id);
        var prava = await db.Opravneni
            .Where(o => o.UzivatelId == kdo.Id)
            .ToListAsync();

        Assert.Equal(2, prava.Count);
        Assert.All(prava, o => Assert.Equal(novaSerie.Id, o.SerieId));
        Assert.Contains(prava, o => o.Role == Role.Spravce && o.ZavodId is null);
        Assert.Contains(prava, o => o.Role == Role.Rozhodci && o.ZavodId == novaRegata.Id);
    }

    private static string TreninkovaRegaty() => TreninkovaRegata.SlugRegaty;
}
