using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Pravidla kalendáře. Čisté funkce, bez databáze — ptá se na ně každý
/// posun zastávky, takže se to musí dát zkoušet levně a hodně.
/// </summary>
public class KalendarTests
{
    [Theory]
    [InlineData(StavZavodu.Planovany, StavZavodu.Potvrzeny)]
    [InlineData(StavZavodu.Potvrzeny, StavZavodu.Vypsany)]
    [InlineData(StavZavodu.Vypsany, StavZavodu.Odjety)]
    public void Radou_se_jde_dopredu_po_jednom_kroku(StavZavodu ze, StavZavodu na)
    {
        Assert.Null(Kalendar.ProcNejde(ze, na, vPoharu: 0));
    }

    [Theory]
    [InlineData(StavZavodu.Potvrzeny, StavZavodu.Planovany)]
    [InlineData(StavZavodu.Vypsany, StavZavodu.Potvrzeny)]
    [InlineData(StavZavodu.Odjety, StavZavodu.Vypsany)]
    public void Krok_zpatky_jde_taky(StavZavodu ze, StavZavodu na)
    {
        // Překlep se musí dát vzít zpět. Z odjeté ale jen tehdy, když se
        // z ní nic nepočítá do poháru — viz testy níž.
        Assert.Null(Kalendar.ProcNejde(ze, na, vPoharu: 0));
    }

    [Theory]
    [InlineData(StavZavodu.Planovany, StavZavodu.Vypsany)]
    [InlineData(StavZavodu.Planovany, StavZavodu.Odjety)]
    [InlineData(StavZavodu.Potvrzeny, StavZavodu.Odjety)]
    public void Dopredu_se_neskace(StavZavodu ze, StavZavodu na)
    {
        // Vypsat závod na termín, který rozhodčí nepotvrdil, by znamenalo,
        // že si organizátor odsouhlasil termín sám.
        Assert.NotNull(Kalendar.ProcNejde(ze, na, vPoharu: 0));
    }

    [Theory]
    [InlineData(StavZavodu.Planovany)]
    [InlineData(StavZavodu.Potvrzeny)]
    [InlineData(StavZavodu.Vypsany)]
    public void Zrusit_jde_vsechno_co_se_jeste_nejelo(StavZavodu ze)
    {
        Assert.Null(Kalendar.ProcNejde(ze, StavZavodu.Zruseny, vPoharu: 0));
    }

    [Fact]
    public void Odjety_zavod_se_zrusit_neda()
    {
        // Jsou v něm výsledky a ty se počítají do poháru — zmizely by, aniž
        // by je kdo smazal.
        var chyba = Kalendar.ProcNejde(StavZavodu.Odjety, StavZavodu.Zruseny, vPoharu: 0);

        Assert.NotNull(chyba);
        Assert.Contains("výsledky", chyba);
    }

    [Fact]
    public void Zrusena_zastavka_se_vraci_jako_planovana()
    {
        Assert.Null(Kalendar.ProcNejde(StavZavodu.Zruseny, StavZavodu.Planovany, vPoharu: 0));

        // Ne rovnou jako vypsaná: obnovený termín musí někdo znovu potvrdit.
        Assert.NotNull(Kalendar.ProcNejde(StavZavodu.Zruseny, StavZavodu.Vypsany, vPoharu: 0));
        Assert.NotNull(Kalendar.ProcNejde(StavZavodu.Zruseny, StavZavodu.Odjety, vPoharu: 0));
    }

    [Fact]
    public void Stav_do_sebe_je_bez_chyby_a_neni_v_nabidce()
    {
        // Dvě kliknutí na totéž tlačítko nemají skončit hláškou; nabídnout
        // se to ale nemá.
        Assert.Null(Kalendar.ProcNejde(StavZavodu.Vypsany, StavZavodu.Vypsany, vPoharu: 0));
        Assert.DoesNotContain(StavZavodu.Vypsany, Kalendar.MozneZ(StavZavodu.Vypsany, vPoharu: 0));
    }

    [Fact]
    public void Nabidka_stavu_sedi_s_tim_co_zapis_pusti()
    {
        // Obrazovka nabízí přesně to, co endpoint dovolí. Kdyby si nabídku
        // počítala sama, rozejde se to při první změně pravidla.
        // I s rozjížďkami v poháru: tam se nabídka liší o krok zpět z odjeté.
        foreach (var vPoharu in new[] { 0, 3 })
        foreach (var ze in Enum.GetValues<StavZavodu>())
        {
            var nabidka = Kalendar.MozneZ(ze, vPoharu).ToList();

            Assert.All(nabidka, na => Assert.Null(Kalendar.ProcNejde(ze, na, vPoharu)));
            Assert.All(
                Enum.GetValues<StavZavodu>().Where(na => na != ze && !nabidka.Contains(na)),
                na => Assert.NotNull(Kalendar.ProcNejde(ze, na, vPoharu)));
        }
    }

    [Theory]
    [InlineData(1, "1 rozjížďka se z ní počítá")]
    [InlineData(3, "3 rozjížďky se z ní počítají")]
    [InlineData(8, "8 rozjížděk se z ní počítá")]
    public void Odjeta_regata_s_vysledky_v_poharu_se_mezi_vypsane_nevraci(int vPoharu, string cast)
    {
        // Konzilium 27. 11. 2026, bod 3: krok zpět by regatu vyndal
        // z průběžného pořadí i s body, a smí ho i pořadatel jediné regaty.
        var chyba = Kalendar.ProcNejde(StavZavodu.Odjety, StavZavodu.Vypsany, vPoharu);

        Assert.NotNull(chyba);
        Assert.Contains(cast, chyba);
        // Hláška musí říct, kudy ven — jinak je to jen zeď.
        Assert.Contains("vyndej z poháru", chyba);
        Assert.DoesNotContain(StavZavodu.Vypsany, Kalendar.MozneZ(StavZavodu.Odjety, vPoharu));
    }

    [Fact]
    public void Prazdna_odjeta_regata_se_mezi_vypsane_vratit_da()
    {
        // Chybné „odjeto" u regaty, ze které v poháru nic není, se musí dát
        // vzít zpět — pravidlo hlídá pohár, ne tlačítko.
        Assert.Null(Kalendar.ProcNejde(StavZavodu.Odjety, StavZavodu.Vypsany, vPoharu: 0));
        Assert.Contains(StavZavodu.Vypsany, Kalendar.MozneZ(StavZavodu.Odjety, vPoharu: 0));
    }

    [Theory]
    [InlineData(StavZavodu.Planovany, StavZavodu.Potvrzeny)]
    [InlineData(StavZavodu.Vypsany, StavZavodu.Potvrzeny)]
    [InlineData(StavZavodu.Vypsany, StavZavodu.Odjety)]
    public void Vysledky_v_poharu_jiny_krok_nezastavi(StavZavodu ze, StavZavodu na)
    {
        // Pravidlo je o jediném kroku. Kdyby se rozlilo dál, nešla by
        // regata s průběžně zveřejňovanými rozjížďkami ani zavřít.
        Assert.Null(Kalendar.ProcNejde(ze, na, vPoharu: 5));
    }

    [Theory]
    [InlineData(StavZavodu.Planovany, Role.Rozhodci)]
    [InlineData(StavZavodu.Potvrzeny, Role.Rozhodci)]
    [InlineData(StavZavodu.Zruseny, Role.Rozhodci)]
    [InlineData(StavZavodu.Vypsany, Role.Organizator)]
    [InlineData(StavZavodu.Odjety, Role.Organizator)]
    public void Termin_patri_rozhodcimu_prubeh_zavodu_poradateli(StavZavodu na, Role kdo)
    {
        Assert.Equal(kdo, Kalendar.KdoSmi(na));
    }

    [Fact]
    public void Spravce_smi_oboji_a_editor_nic()
    {
        // Neopisuje se to do kalendáře, plyne to z `Prava`. Zkouší se to
        // tady proto, že na tom stojí, kdo tlačítka uvidí.
        var spravce = new[] { new UdeleneRole(Role.Spravce, 1) };
        var editor = new[] { new UdeleneRole(Role.Editor, 1) };

        foreach (var na in Enum.GetValues<StavZavodu>())
        {
            Assert.True(Prava.Smi(spravce, new Pozadavek(Kalendar.KdoSmi(na), 1, 7)));
            Assert.False(Prava.Smi(editor, new Pozadavek(Kalendar.KdoSmi(na), 1, 7)));
        }
    }

    [Fact]
    public void Poradatel_jedne_zastavky_hne_jen_svoji()
    {
        var organizator = new[] { new UdeleneRole(Role.Organizator, 1, 7) };

        Assert.True(Prava.Smi(organizator, new Pozadavek(Role.Organizator, 1, 7)));
        Assert.False(Prava.Smi(organizator, new Pozadavek(Role.Organizator, 1, 8)));

        // A termín nepotvrzuje ani na té svojí.
        Assert.False(Prava.Smi(organizator, new Pozadavek(Role.Rozhodci, 1, 7)));
    }

    [Theory]
    [InlineData("Radavská regata", "radavska-regata")]
    [InlineData("24hodinovka", "24hodinovka")]
    [InlineData("O pohár Vltavy", "o-pohar-vltavy")]
    public void Adresa_vznikne_z_nazvu(string nazev, string ocekavano)
    {
        Assert.Equal(ocekavano, Kalendar.Slug(nazev));
    }

    [Fact]
    public void Adresa_se_vejde_do_sloupce()
    {
        // Sloupec zastávky má 80 znaků, kdežto článek 120 — delší slug by
        // padl až při zápisu do databáze.
        var dlouhy = Kalendar.Slug(new string('a', 300));

        Assert.True(dlouhy.Length <= 80);
        Assert.False(dlouhy.EndsWith('-'));
    }

    [Fact]
    public void Nazev_je_povinny_a_musi_z_nej_jit_adresa()
    {
        var datum = new DateOnly(2026, 5, 16);

        Assert.NotNull(Kalendar.ProcNejdeUlozit("", datum, null, "slug"));
        Assert.NotNull(Kalendar.ProcNejdeUlozit("???", datum, null, Kalendar.Slug("???")));
        Assert.Null(Kalendar.ProcNejdeUlozit("Radavská regata", datum, null, "radavska-regata"));
    }

    [Fact]
    public void Konec_zavodu_nesmi_byt_pred_zacatkem()
    {
        var zacatek = new DateOnly(2026, 5, 16);

        Assert.NotNull(Kalendar.ProcNejdeUlozit("Regata", zacatek, zacatek.AddDays(-1), "regata"));

        // Jednodenní zapsaný dvakrát je neškodný.
        Assert.Null(Kalendar.ProcNejdeUlozit("Regata", zacatek, zacatek, "regata"));
        Assert.Null(Kalendar.ProcNejdeUlozit("Regata", zacatek, zacatek.AddDays(1), "regata"));
    }

    [Fact]
    public void Presun_potvrzene_zastavky_si_pamatuje_puvodni_termin()
    {
        var puvodni = new DateOnly(2026, 5, 16);
        var novy = new DateOnly(2026, 5, 23);

        Assert.Equal(puvodni, Kalendar.PuvodniPoPresunu(StavZavodu.Potvrzeny, puvodni, novy, null));

        // Pamatuje se první termín, ne předposlední: to je ten, na který se
        // lidé chystali.
        Assert.Equal(
            puvodni,
            Kalendar.PuvodniPoPresunu(StavZavodu.Vypsany, novy, novy.AddDays(7), puvodni));
    }

    [Fact]
    public void Planovana_zastavka_se_nepresouva_jen_meni_termin()
    {
        // Předběžný kalendář je návrh. Hlásit u něj „přesunuto z" by
        // znamenalo tvrdit, že něco platilo, když nic neplatilo.
        var puvodni = new DateOnly(2026, 5, 16);

        Assert.Null(Kalendar.PuvodniPoPresunu(
            StavZavodu.Planovany, puvodni, puvodni.AddDays(7), null));
    }

    [Fact]
    public void Stejny_termin_nic_neprepise()
    {
        var datum = new DateOnly(2026, 5, 16);
        var drivejsi = new DateOnly(2026, 5, 9);

        Assert.Equal(drivejsi, Kalendar.PuvodniPoPresunu(StavZavodu.Vypsany, datum, datum, drivejsi));
    }

    [Fact]
    public void Kalendar_se_radi_casem()
    {
        // Zastávka doplněná dodatečně nesmí skončit v ročníku až za Vánoční
        // regatou jen proto, že dostala nejvyšší číslo.
        var poradi = Kalendar.Preradit([
            (Id: 1, Datum: new DateOnly(2026, 4, 25), Poradi: 1),
            (Id: 2, Datum: new DateOnly(2026, 12, 12), Poradi: 2),
            (Id: 3, Datum: new DateOnly(2026, 5, 9), Poradi: 3),
        ]);

        Assert.Equal(1, poradi[1]);
        Assert.Equal(2, poradi[3]);
        Assert.Equal(3, poradi[2]);
    }

    [Fact]
    public void Shodny_termin_rozhodne_dosavadni_poradi()
    {
        // Dvoudenní víkend se nesmí přehazovat při každém uložení.
        var vstup = new[]
        {
            (Id: 5, Datum: new DateOnly(2026, 7, 11), Poradi: 2),
            (Id: 4, Datum: new DateOnly(2026, 7, 11), Poradi: 1),
        };

        Assert.Equal(1, Kalendar.Preradit(vstup)[4]);
        Assert.Equal(2, Kalendar.Preradit(vstup)[5]);
    }

    /// <summary>
    /// <b>Počty do poháru jdou zadat z kalendáře.</b> Do 16. 10. 2026 je
    /// nesl jen import ročníku, takže regata vypsaná klikáním měla navždy
    /// škrty 0 a koeficient 1,0 — u okruhové regaty je přitom obvyklý jeden
    /// škrt.
    /// </summary>
    [Fact]
    public void Pocty_do_poharu_pousti_bezne_hodnoty()
    {
        Assert.Null(Kalendar.ProcNejdouPocty(1, 1.0m));
        Assert.Null(Kalendar.ProcNejdouPocty(0, 0.5m));
        Assert.Null(Kalendar.ProcNejdouPocty(3, Kalendar.KoeficientNejvic));
        Assert.Null(Kalendar.ProcNejdouPocty(Kalendar.SkrtuNejvic, 1.0m));

        // Nezadáno není nula: starý klient pole neposílá a úprava termínu
        // nesmí naimportovanému ročníku přepsat, co v něm je.
        Assert.Null(Kalendar.ProcNejdouPocty(null, null));
    }

    [Theory]
    [InlineData(-1, 1.0, "Počet škrtů")]
    [InlineData(1, 0.0, "kladný")]
    [InlineData(1, -2.0, "kladný")]
    [InlineData(1, 11.0, "nejvýš")]
    // Horní mez škrtů držela jen obrazovka (`max="20"`), server pustil 99
    // (testovací session, 16. 10. 2026).
    [InlineData(21, 1.0, "nejvýš 20")]
    [InlineData(99, 1.0, "nejvýš 20")]
    public void Pocty_do_poharu_odmitnou_preklep(int skrty, double koeficient, string vetaObsahuje)
    {
        var chyba = Kalendar.ProcNejdouPocty(skrty, (decimal)koeficient);

        Assert.NotNull(chyba);
        Assert.Contains(vetaObsahuje, chyba);
    }

    /// <summary>
    /// <b>Regata patří do roku svého ročníku.</b> Kalendář je kalendář
    /// jednoho ročníku, takže termín v jiném roce je skoro jistě překlep —
    /// při průchodu scénáři Izolepy (15. 10. 2026) jsem do ročníku 2026
    /// vypsal regatu na rok 2027 a nic se neozvalo.
    /// </summary>
    [Fact]
    public void Termin_mimo_rok_rocniku_se_odmitne()
    {
        var vRoce = new DateOnly(2026, 6, 20);
        var jinyRok = new DateOnly(2027, 6, 19);

        Assert.Null(Kalendar.ProcNejdeUlozit("Izolepa", vRoce, null, "izolepa", 2026));

        var chyba = Kalendar.ProcNejdeUlozit("Izolepa", jinyRok, null, "izolepa", 2026);
        Assert.NotNull(chyba);
        Assert.Contains("2027", chyba);

        // Vícedenní závod přes Silvestra ročník taky přesahuje.
        var konec = Kalendar.ProcNejdeUlozit(
            "Silvestr", new DateOnly(2026, 12, 31), new DateOnly(2027, 1, 1), "silvestr", 2026);
        Assert.NotNull(konec);
        Assert.Contains("konec závodu", konec);

        // Bez roku se nehlídá nic — volající, který ho nezná, ať projde.
        Assert.Null(Kalendar.ProcNejdeUlozit("Izolepa", jinyRok, null, "izolepa"));
    }

    // --- Přesun závodu a zpráva o něm (ZPJ 80, nález K5) ---

    /// <summary>
    /// Podmínka pro zprávu musí být tatáž jako pro zapamatování původního
    /// data. Kdyby se rozešly, aplikace by hlásila přesun, který si
    /// nepamatuje, nebo si pamatovala přesun, o kterém mlčí.
    /// </summary>
    [Theory]
    [InlineData(StavZavodu.Vypsany, "2027-05-15", "2027-05-22", true)]
    [InlineData(StavZavodu.Vypsany, "2027-05-15", "2027-05-15", false)]
    [InlineData(StavZavodu.Planovany, "2027-05-15", "2027-05-22", false)]
    public void Presun_hlasi_totez_co_si_pamatuje(
        StavZavodu stav, string stare, string nove, bool cekamPresun)
    {
        var a = DateOnly.Parse(stare);
        var b = DateOnly.Parse(nove);

        Assert.Equal(cekamPresun, Kalendar.JdeOPresun(stav, a, b));

        // Druhá polovina téhož: po přesunu se pamatuje původní termín.
        var puvodni = Kalendar.PuvodniPoPresunu(stav, a, b, null);
        Assert.Equal(cekamPresun, puvodni is not null);
    }

    /// <summary>
    /// Druhý přesun nepřepíše, co se pamatuje — ale dát o sobě vědět musí
    /// stejně, protože lidé se chystali na termín, který platil naposledy.
    /// </summary>
    [Fact]
    public void Druhy_presun_se_hlasi_taky_i_kdyz_puvodni_datum_zustava()
    {
        var prvni = new DateOnly(2027, 5, 15);
        var druhy = new DateOnly(2027, 5, 22);
        var treti = new DateOnly(2027, 5, 29);

        Assert.True(Kalendar.JdeOPresun(StavZavodu.Vypsany, druhy, treti));
        Assert.Equal(prvni, Kalendar.PuvodniPoPresunu(StavZavodu.Vypsany, druhy, treti, prvni));
    }
    /// <summary>
    /// R46: věta upozornění o přesunu podle závěru konzilia rozhodčího 2 —
    /// s důvodem, bez něj, a u komunitní akce.
    /// </summary>
    [Theory]
    [InlineData(DruhZastavky.Pohar, "vítr nad 15 m/s", "Regata Jarní vítr se přesouvá na 22. 5. 2027: vítr nad 15 m/s.")]
    [InlineData(DruhZastavky.Pohar, "vysoká voda.", "Regata Jarní vítr se přesouvá na 22. 5. 2027: vysoká voda.")]
    [InlineData(DruhZastavky.Pohar, null, "Regata Jarní vítr se přesouvá na 22. 5. 2027.")]
    [InlineData(DruhZastavky.Pohar, "  ", "Regata Jarní vítr se přesouvá na 22. 5. 2027.")]
    [InlineData(DruhZastavky.Akce, null, "Akce Jarní vítr se přesouvá na 22. 5. 2027.")]
    public void Veta_presunu_nese_datum_a_duvod(DruhZastavky druh, string? duvod, string cekam) =>
        Assert.Equal(cekam, Kalendar.VetaPresunu(druh, "Jarní vítr", "22. 5. 2027", duvod));

    [Fact]
    public void Dlouhy_duvod_presunu_se_odmitne()
    {
        Assert.Null(Kalendar.ProcNejdeDuvodPresunu(null));
        Assert.Null(Kalendar.ProcNejdeDuvodPresunu(new string('x', Kalendar.DuvodPresunuMax)));
        Assert.NotNull(Kalendar.ProcNejdeDuvodPresunu(new string('x', Kalendar.DuvodPresunuMax + 1)));
    }
}
