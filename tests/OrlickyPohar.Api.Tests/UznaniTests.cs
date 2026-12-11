using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Pravidla uznání výsledků za celou regatu (konzilium 4. 12. 2026,
/// <c>docs/konzilium/uznani-vysledku/ZAVER.md</c>) bez databáze: podmínky,
/// lhůta regaty, zmrazení uznané regaty, otisk a práva.
/// <para>
/// Hodiny stojí v neděli 16. 5. 2027 v 18:00 pražského času; regata byla
/// v sobotu.
/// </para>
/// </summary>
public class UznaniTests
{
    private static readonly DateTimeOffset Ted = new(2027, 5, 16, 16, 0, 0, TimeSpan.Zero);
    private static readonly DateOnly Sobota = new(2027, 5, 15);

    private static RozjizdkaProUznani Dojeta(
        int cislo, DateTimeOffset? posledni = null, StavVysledku stav = StavVysledku.Navrzeno,
        int revize = 1, int? revizePriVraceni = null, int? id = null) =>
        new(id ?? cislo, cislo, StavRozjizdky.Dokoncena, stav, DoSerie: true, revize, revizePriVraceni,
            MaVysledek: true, posledni ?? Ted.AddHours(-26));

    private static RegataProUznani Regata(params RozjizdkaProUznani[] rozjizdky) =>
        new(StavZavodu.Vypsany, Sobota, null, KonecRegatyPlati: false, KonecDneV: null, Uznana: false, rozjizdky);

    private static PodminkaUznaniDto Podminka(IEnumerable<PodminkaUznaniDto> podminky, string kod) =>
        podminky.First(p => p.Kod == kod);

    // ---- podmínky ---------------------------------------------------------

    [Fact]
    public void Den_po_regate_s_dojetou_rozjizdkou_a_uplynulou_lhutou_jde_uznat()
    {
        var podminky = Uznani.Podminky(Regata(Dojeta(1), Dojeta(2)), Ted);

        Assert.All(podminky, p => Assert.True(p.Splnena, p.Veta));
        Assert.Empty(Uznani.ProcNejdeUznat(Regata(Dojeta(1)), Ted, sZkracenim: false));
    }

    [Fact]
    public void Nesplnene_podminky_prijdou_vsechny_najednou_i_s_cislem_rozjizdky()
    {
        // Sobota odpoledne: regata ještě nekončí, třetí rozjížďka se jede,
        // druhá dojela před hodinou a lhůta běží.
        var vSobotu = new DateTimeOffset(2027, 5, 15, 14, 0, 0, TimeSpan.Zero);
        var regata = Regata(
            Dojeta(1, vSobotu.AddHours(-3)),
            Dojeta(2, vSobotu.AddHours(-1)),
            new RozjizdkaProUznani(3, 3, StavRozjizdky.Probiha, StavVysledku.Navrzeno, true, 0, null, false, null));

        var nesplnene = Uznani.ProcNejdeUznat(regata, vSobotu, sZkracenim: false);

        Assert.Equal(["skoncila", "jede", "lhuta"], nesplnene.Select(p => p.Kod));
        Assert.Equal(3, Podminka(nesplnene, "jede").Rozjizdka);
        Assert.Contains("3. rozjížďka se ještě jede", Podminka(nesplnene, "jede").Veta);
        // Lhůta jde vyřešit zkrácením v témž kroku — web nabídne „Uznat a zkrátit".
        Assert.True(Podminka(nesplnene, "lhuta").ZkratitJde);
        Assert.Contains("17:00", Podminka(nesplnene, "lhuta").Veta);
    }

    [Theory]
    [InlineData("konec-regaty", true)]
    [InlineData("odjeta", true)]
    [InlineData("den-po", true)]
    [InlineData("posledni-den", false)]
    public void Regata_skoncila_koncem_regaty_stavem_nebo_dnem_po(string pripad, bool skoncila)
    {
        var vSobotu = new DateTimeOffset(2027, 5, 15, 18, 0, 0, TimeSpan.Zero);
        var regata = Regata(Dojeta(1));
        var (r, ted) = pripad switch
        {
            "konec-regaty" => (regata with { KonecRegatyPlati = true, KonecDneV = vSobotu }, vSobotu),
            "odjeta" => (regata with { Stav = StavZavodu.Odjety }, vSobotu),
            "den-po" => (regata, Ted),
            // Poslední den sám nestačí: vícedenní regata by šla uznat ráno
            // po prvním dni, a ta se po dnech neuznává.
            _ => (regata, vSobotu),
        };

        Assert.Equal(skoncila, Uznani.Skoncila(r, ted));
    }

    [Fact]
    public void Ohlasena_rozjizdka_ktera_nejela_drzi()
    {
        var regata = Regata(
            Dojeta(1),
            new RozjizdkaProUznani(2, 2, StavRozjizdky.Planovana, StavVysledku.Navrzeno, true, 0, null, false, null));

        var jede = Assert.Single(Uznani.ProcNejdeUznat(regata, Ted, false));
        Assert.Equal(2, jede.Rozjizdka);
    }

    [Fact]
    public void Zrusena_rozjizdka_nedrzi_a_nepocita_se()
    {
        var regata = Regata(
            Dojeta(1),
            new RozjizdkaProUznani(2, 2, StavRozjizdky.Zrusena, StavVysledku.Eliminovano, true, 0, null, false,
                Ted.AddMinutes(-10)));

        // Dojezd ve zrušené rozjížďce lhůtu neposouvá.
        Assert.Empty(Uznani.ProcNejdeUznat(regata, Ted, false));
    }

    [Fact]
    public void Bez_lodi_v_cili_uznat_nejde()
    {
        var regata = Regata(new RozjizdkaProUznani(
            1, 1, StavRozjizdky.Dokoncena, StavVysledku.Navrzeno, true, 1, null, MaVysledek: false, null));

        Assert.Equal("vysledek", Assert.Single(Uznani.ProcNejdeUznat(regata, Ted, false)).Kod);
    }

    [Theory]
    [InlineData(3, 3, false)] // vrácená, od té doby nikdo neuložil
    [InlineData(4, 3, true)]  // opravený zápis uložený
    [InlineData(3, null, true)] // vrácená před zavedením — poznat to nejde, nedrží
    public void Vracena_k_reviziI_drzi_jen_dokud_nikdo_neulozil(int revize, int? priVraceni, bool jde)
    {
        var regata = Regata(Dojeta(1, stav: StavVysledku.KRevizi, revize: revize, revizePriVraceni: priVraceni));

        var nesplnene = Uznani.ProcNejdeUznat(regata, Ted, false);
        Assert.Equal(jde, nesplnene.Count == 0);
        if (!jde) Assert.Equal(1, Assert.Single(nesplnene).Rozjizdka);
    }

    [Fact]
    public void Uznana_regata_znovu_uznat_nejde()
    {
        var regata = Regata(Dojeta(1)) with { Uznana = true };
        Assert.Equal("uznana", Assert.Single(Uznani.ProcNejdeUznat(regata, Ted, false)).Kod);
    }

    // ---- lhůta regaty -------------------------------------------------------

    [Fact]
    public void Lhuta_jsou_dve_hodiny_od_posledni_lodi_cele_regaty()
    {
        var regata = Regata(Dojeta(1, Ted.AddHours(-3)), Dojeta(2, Ted.AddMinutes(-30)));

        var lhuta = Uznani.Lhuta(regata, Ted);

        Assert.Equal(Ted.AddMinutes(-30), lhuta.Zaklad);
        Assert.Equal(Ted.AddMinutes(90), lhuta.Do);
        Assert.False(lhuta.Uplynula);
    }

    [Fact]
    public void Zkraceni_v_temze_pozadavku_lhutu_uvolni()
    {
        var regata = Regata(Dojeta(1, Ted.AddMinutes(-30)));

        Assert.Equal("lhuta", Assert.Single(Uznani.ProcNejdeUznat(regata, Ted, sZkracenim: false)).Kod);
        Assert.Empty(Uznani.ProcNejdeUznat(regata, Ted, sZkracenim: true));
    }

    [Fact]
    public void Zkraceni_plati_jen_nad_zakladem_nad_kterym_bylo_vydane()
    {
        var dojezd = Ted.AddMinutes(-60);
        var regata = Regata(Dojeta(1, dojezd)) with { ZkracenaDo = Ted.AddMinutes(-5), ZkracenaZaklad = dojezd };

        var platne = Uznani.Lhuta(regata, Ted);
        Assert.True(platne.Uplynula);
        Assert.True(platne.Zkracena);
        Assert.Null(platne.ZkraceniNeplati);

        // Mezitím dojela loď později: zkrácení přestane platit a řekne proč.
        var posunuta = regata with { Rozjizdky = [Dojeta(1, dojezd), Dojeta(2, Ted.AddMinutes(-10))] };
        var neplatne = Uznani.Lhuta(posunuta, Ted);
        Assert.False(neplatne.Uplynula);
        Assert.False(neplatne.Zkracena);
        Assert.Contains("přestalo platit", neplatne.ZkraceniNeplati);
    }

    [Fact]
    public void Fixace_po_uznani_plati_dokud_nedojede_nova_rozjizdka()
    {
        var fixovano = Ted.AddDays(-1);
        var regata = Regata(Dojeta(1, Ted.AddMinutes(-20), id: 11)) with
        {
            FixovanaDo = fixovano, RozjizdkyPriUznani = [11],
        };

        // Oprava existující rozjížďky lhůtu znovu nespouští, i když se
        // poslední dojezd posunul.
        var opravena = Uznani.Lhuta(regata, Ted);
        Assert.True(opravena.Fixovana);
        Assert.True(opravena.Uplynula);
        Assert.Equal(fixovano, opravena.Do);

        // Rozjížďka, která při uznání neexistovala, má svou lhůtu.
        var sNovou = regata with { Rozjizdky = [.. regata.Rozjizdky, Dojeta(2, Ted.AddMinutes(-20), id: 12)] };
        var nova = Uznani.Lhuta(sNovou, Ted);
        Assert.False(nova.Fixovana);
        Assert.False(nova.Uplynula);
    }

    [Fact]
    public void Bez_casu_dojezdu_lhuta_neni_a_uznani_nedrzi()
    {
        var regata = Regata(new RozjizdkaProUznani(
            1, 1, StavRozjizdky.Dokoncena, StavVysledku.Navrzeno, true, 1, null, MaVysledek: true, null));

        Assert.True(Uznani.Lhuta(regata, Ted).Uplynula);
        Assert.Empty(Uznani.ProcNejdeUznat(regata, Ted, false));
    }

    /// <summary>
    /// <b>Vypnuté protesty</b> (Filip, 12. 12. 2026): komise nečeká na
    /// lhůtu — běžící lhůta uznání nedrží a podmínka lhůty v seznamu není.
    /// Zkrácení i fixace zůstávají v datech, jen se nepoužijí.
    /// </summary>
    [Fact]
    public void Vypnute_protesty_lhutu_nemaji_a_uznani_nedrzi()
    {
        var odjeta = Regata(Dojeta(1, Ted.AddMinutes(-10))) with
        {
            Stav = StavZavodu.Odjety,
            ZkracenaDo = Ted.AddMinutes(-5),
            ZkracenaZaklad = Ted.AddMinutes(-10),
        };
        Assert.Contains(Uznani.ProcNejdeUznat(odjeta with { ZkracenaDo = null }, Ted, false), p => p.Kod == "lhuta");

        var vypnute = odjeta with { ProtestyVypnute = true };
        var lhuta = Uznani.Lhuta(vypnute, Ted);

        Assert.True(lhuta.Uplynula);
        Assert.Null(lhuta.Do);
        Assert.False(lhuta.Zkracena);
        Assert.DoesNotContain(Uznani.Podminky(vypnute, Ted), p => p.Kod == "lhuta");
        Assert.Empty(Uznani.ProcNejdeUznat(vypnute, Ted, false));
    }

    // ---- zmrazení -------------------------------------------------------------

    [Theory]
    [InlineData(UkonNadRegatou.ZapisSady, false)]
    [InlineData(UkonNadRegatou.PrevzetiNavrhu, false)]
    [InlineData(UkonNadRegatou.PrechodStavu, false)]
    [InlineData(UkonNadRegatou.DoSerie, false)]
    [InlineData(UkonNadRegatou.OhlaseniRozjizdky, false)]
    [InlineData(UkonNadRegatou.StartRozjizdky, false)]
    [InlineData(UkonNadRegatou.ZkraceniLhuty, false)]
    [InlineData(UkonNadRegatou.ZmenaPravidel, false)]
    [InlineData(UkonNadRegatou.ZmenaStavuRegaty, false)]
    [InlineData(UkonNadRegatou.StazeniRegaty, false)]
    [InlineData(UkonNadRegatou.ImportBezOpravy, false)]
    [InlineData(UkonNadRegatou.DeaktivaceLodi, true)]
    [InlineData(UkonNadRegatou.Automat, true)]
    [InlineData(UkonNadRegatou.ImportOprava, true)]
    public void Uznana_regata_odmitne_vsechno_co_hybe_cisly(UkonNadRegatou ukon, bool projde)
    {
        Assert.Equal(projde ? null : Uznani.RegataJeUznana, Uznani.ProcNejdeUkon(ukon, uznana: true));
        // Neuznaná nedrží nic.
        Assert.Null(Uznani.ProcNejdeUkon(ukon, uznana: false));
    }

    [Theory]
    [InlineData(StavVysledku.Schvaleno, StavVysledku.Potvrzeno, true)]
    [InlineData(StavVysledku.Schvaleno, StavVysledku.KRevizi, false)]
    [InlineData(StavVysledku.Schvaleno, StavVysledku.Eliminovano, false)]
    [InlineData(StavVysledku.Eliminovano, StavVysledku.Navrzeno, false)]
    public void Nad_uznanou_projde_jen_archivni_potvrzeni(StavVysledku ze, StavVysledku na, bool projde)
    {
        Assert.Equal(projde, Uznani.ProcNejdePrechod(true, ze, na) is null);
        Assert.Null(Uznani.ProcNejdePrechod(false, ze, na));
    }

    [Fact]
    public void Vzit_zpet_jde_jen_uznanou_a_s_duvodem()
    {
        Assert.NotNull(Uznani.ProcNejdeVzitZpet(false, "Pozdní protest."));
        Assert.Equal(Uznani.DuvodZpetChybi, Uznani.ProcNejdeVzitZpet(true, "  "));
        Assert.Null(Uznani.ProcNejdeVzitZpet(true, "Pozdní protest."));
    }

    // ---- otisk a práva --------------------------------------------------------

    [Fact]
    public void Otisk_rekne_ktera_rozjizdka_se_zmenila()
    {
        var rozjizdky = new[] { Dojeta(1, revize: 3), Dojeta(2, revize: 5) };

        Assert.Null(Uznani.ProcNesediOtisk([new(1, 3), new(2, 5)], rozjizdky));
        Assert.StartsWith("2. rozjížďka se mezitím změnila",
            Uznani.ProcNesediOtisk([new(1, 3), new(2, 4)], rozjizdky));
        Assert.Contains("přibyla 2. rozjížďka", Uznani.ProcNesediOtisk([new(1, 3)], rozjizdky));
        Assert.Contains("3. rozjížďka mezitím zmizela",
            Uznani.ProcNesediOtisk([new(1, 3), new(2, 5), new(3, 1)], rozjizdky));
    }

    [Theory]
    [InlineData(true, false, false, true)]
    [InlineData(false, true, true, true)]
    [InlineData(false, true, false, false)]
    [InlineData(false, false, true, false)]
    public void Uznava_rozhodci_a_poradatel_jen_s_prepinacem(
        bool rozhodci, bool poradatel, bool prepinac, bool smi) =>
        Assert.Equal(smi, Uznani.Smi(rozhodci, poradatel, prepinac));

    // ---- snímek a předběžné ---------------------------------------------------

    [Fact]
    public void Snimek_projde_ulozenim_a_porovnava_obsah_ne_text()
    {
        var snimek = new SnimekUznani(1,
        [
            new(1, true, Ted.AddHours(-30), 4,
            [
                new(7, 1, null, Ted.AddHours(-29), 3600),
                new(8, null, KodVysledku.Dnf, null, null),
            ]),
        ]);

        var nacteny = Uznani.Nacti(Uznani.Uloz(snimek))!;
        Assert.True(Uznani.StejneVysledky(snimek, nacteny));

        // Tentýž okamžik s jiným posunem (migrace píše UTC) je tentýž snímek.
        var vPraze = nacteny with
        {
            Rozjizdky = [nacteny.Rozjizdky[0] with { StartV = nacteny.Rozjizdky[0].StartV!.Value.ToOffset(TimeSpan.FromHours(2)) }],
        };
        Assert.True(Uznani.StejneVysledky(snimek, vPraze));

        var jiny = nacteny with
        {
            Rozjizdky = [nacteny.Rozjizdky[0] with { Vysledky = [nacteny.Rozjizdky[0].Vysledky[0] with { PoradiVCili = 2 }] }],
        };
        Assert.False(Uznani.StejneVysledky(snimek, jiny));
        Assert.Null(Uznani.Nacti(null));
    }

    [Fact]
    public void Snimek_z_migrace_se_precte()
    {
        // Tvar, jaký píše SQL v migraci UznaniVysledku: čas s „Z", čas jízdy v sekundách.
        const string json = """
            {"verze": 1, "rozjizdky": [{"cislo": 1, "doSerie": true, "startV": "2026-06-14T10:00:00.000000Z",
              "revize": 0, "vysledky": [{"ucastId": 5, "poradiVCili": 1, "kod": null,
              "dojezdV": null, "casSekundy": 93600}, {"ucastId": 6, "poradiVCili": null, "kod": 1,
              "dojezdV": "2026-06-15T12:00:00.000000Z", "casSekundy": null}]}]}
            """;

        var snimek = Uznani.Nacti(json)!;
        var r = Assert.Single(snimek.Rozjizdky);
        Assert.Equal(93600, r.Vysledky[0].CasSekundy);
        Assert.Equal(KodVysledku.Dnf, r.Vysledky[1].Kod);
        Assert.Equal(new DateTimeOffset(2026, 6, 15, 12, 0, 0, TimeSpan.Zero), r.Vysledky[1].DojezdV);
    }

    [Theory]
    [InlineData(false, StavRozjizdky.Dokoncena, StavVysledku.Navrzeno, false, true)]
    [InlineData(false, StavRozjizdky.Probiha, StavVysledku.Navrzeno, false, false)]
    [InlineData(false, StavRozjizdky.Probiha, StavVysledku.Navrzeno, true, true)]
    [InlineData(false, StavRozjizdky.Zrusena, StavVysledku.Eliminovano, true, false)]
    [InlineData(true, StavRozjizdky.Probiha, StavVysledku.Navrzeno, false, true)]
    public void Dojeta_rozjizdka_je_venku_sama_jako_predbezna(
        bool publikovano, StavRozjizdky stav, StavVysledku vysledky, bool dej, bool venku) =>
        Assert.Equal(venku, Uznani.Venku(publikovano, stav, vysledky, dej));

    [Fact]
    public void Vyveseni_se_zapise_jednou_s_revizi()
    {
        var r = new Rozjizdka { Stav = StavRozjizdky.Dokoncena, Revize = 3 };
        Uznani.Vyves(r, Ted);
        r.Revize = 5;
        Uznani.Vyves(r, Ted.AddHours(1));

        Assert.Equal(Ted, r.PredbezneVyvesenoV);
        Assert.Equal(3, r.RevizePriVyveseni);

        var jede = new Rozjizdka { Stav = StavRozjizdky.Probiha };
        Uznani.Vyves(jede, Ted);
        Assert.Null(jede.PredbezneVyvesenoV);
    }

    [Fact]
    public void Opravuje_se_otevrena_zmenena_a_nova_rozjizdka()
    {
        var snimek = new SnimekUznani(1, [new(1, true, null, 2, []), new(2, true, null, 4, []), new(3, true, null, 1, [])]);
        var zive = new[]
        {
            new Rozjizdka { Cislo = 1, Revize = 2, StavVysledku = StavVysledku.Schvaleno },
            new Rozjizdka { Cislo = 2, Revize = 5, StavVysledku = StavVysledku.Schvaleno },
            new Rozjizdka { Cislo = 3, Revize = 1, StavVysledku = StavVysledku.KRevizi },
            new Rozjizdka { Cislo = 4, Revize = 1, StavVysledku = StavVysledku.Schvaleno },
        };

        Assert.Equal([2, 3, 4], UznaniSprava.Opravuje(snimek, zive));
    }
}
