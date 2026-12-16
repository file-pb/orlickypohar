using OrlickyPohar.Api.Features.Identita;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Workflow výsledků. Čisté funkce, bez databáze — plán to říká rovnou:
/// přechody hlídá jedna funkce s testy, ne rozeseté podmínky po endpointech.
/// </summary>
public class WorkflowTests
{
    private const bool Kdokoliv = false;
    private const bool Spravce = true;

    /// <summary>
    /// <b>Řada má tři stupně</b> (nález K3, 7. 11. 2026). Mezi návrhem
    /// a potvrzením býval ještě „ověřeno" — jenže ověřoval i schvaloval
    /// tentýž rozhodčí, hned po sobě, takže druhý krok nikoho nestřežil.
    /// Tenhle test tu stojí proto, aby se čtvrtý stupeň nevrátil potichu:
    /// vrátit ho má smysl až s protesty (nález K2), a to bude vědomé
    /// rozhodnutí, ne přehlédnutí.
    /// </summary>
    [Fact]
    public void Rada_je_tristupnova_dokud_nejsou_protesty()
    {
        Assert.Equal(
            [StavVysledku.Navrzeno, StavVysledku.Schvaleno, StavVysledku.Potvrzeno],
            Workflow.Rada);

        // A jmenovitě: žádný stav se netváří jako samostatné „ověření".
        Assert.DoesNotContain(
            Enum.GetValues<StavVysledku>(),
            s => Workflow.Nazev(s).StartsWith("Ověř", StringComparison.Ordinal));
    }

    [Theory]
    [InlineData(StavVysledku.Navrzeno, StavVysledku.Schvaleno)]
    [InlineData(StavVysledku.Schvaleno, StavVysledku.Potvrzeno)]
    public void Radou_se_jde_po_jednom_kroku(StavVysledku ze, StavVysledku na)
    {
        Assert.Null(Workflow.ProcNejde(ze, na, Kdokoliv));
    }

    [Theory]
    [InlineData(StavVysledku.Navrzeno, StavVysledku.Potvrzeno)]
    public void Preskocit_smi_jen_spravce(StavVysledku ze, StavVysledku na)
    {
        // Každý stupeň je něčí podpis — proto se běžně neskáče. Správce ve
        // svém rozsahu smí všechno, včetně „tenhle závod jsem si prošel sám".
        Assert.NotNull(Workflow.ProcNejde(ze, na, Kdokoliv));
        Assert.Null(Workflow.ProcNejde(ze, na, Spravce));
    }

    [Theory]
    [InlineData(StavVysledku.Schvaleno, StavVysledku.Navrzeno)]
    [InlineData(StavVysledku.Potvrzeno, StavVysledku.Schvaleno)]
    public void Zpatky_se_couvat_neda_ani_spravci(StavVysledku ze, StavVysledku na)
    {
        // Vrácení má důvod a ten je k ničemu, když se dá obejít couvnutím
        // o stupeň. I správce tedy vrací k revizi.
        var chyba = Workflow.ProcNejde(ze, na, Spravce);

        Assert.NotNull(chyba);
        Assert.Contains("revizi", chyba);
    }

    [Theory]
    [InlineData(StavVysledku.Schvaleno)]
    [InlineData(StavVysledku.Potvrzeno)]
    public void K_revizi_jde_vratit_cokoliv_zkontrolovaneho(StavVysledku ze)
    {
        Assert.Null(Workflow.ProcNejde(ze, StavVysledku.KRevizi, Kdokoliv));
    }

    /// <summary>Jinak by revize byla obchvat kolem důvodu vrácení (VY6).</summary>
    [Fact]
    public void Zrusena_se_k_revizi_nevraci()
    {
        Assert.NotNull(Workflow.ProcNejde(StavVysledku.Eliminovano, StavVysledku.KRevizi, Spravce));
        Assert.DoesNotContain(StavVysledku.KRevizi, Workflow.MozneZ(StavVysledku.Eliminovano, Spravce));
    }

    [Fact]
    public void Navrh_se_nema_k_cemu_vracet()
    {
        Assert.NotNull(Workflow.ProcNejde(StavVysledku.Navrzeno, StavVysledku.KRevizi, Spravce));
    }

    [Fact]
    public void Vraceni_k_revizi_chce_duvod()
    {
        Assert.NotNull(Workflow.ProcNejdeBezDuvodu(StavVysledku.KRevizi, null));
        Assert.NotNull(Workflow.ProcNejdeBezDuvodu(StavVysledku.KRevizi, "   "));
        Assert.Null(Workflow.ProcNejdeBezDuvodu(StavVysledku.KRevizi, "U Aničky sedí čas, ne pořadí."));

        // Jinde by to bylo formulářové pole navíc u úkonu na jedno kliknutí.
        Assert.Null(Workflow.ProcNejdeBezDuvodu(StavVysledku.Schvaleno, null));
    }

    [Theory]
    [InlineData(StavVysledku.KRevizi)]
    [InlineData(StavVysledku.Eliminovano)]
    public void Zpatky_do_hry_se_vraci_jako_navrh(StavVysledku ze)
    {
        Assert.Null(Workflow.ProcNejde(ze, StavVysledku.Navrzeno, Kdokoliv));

        // Opravený zápis musí projít ověřením znovu, jinak je revize
        // jen zdržení.
        Assert.NotNull(Workflow.ProcNejde(ze, StavVysledku.Schvaleno, Spravce));
        Assert.NotNull(Workflow.ProcNejde(ze, StavVysledku.Potvrzeno, Spravce));
    }

    [Fact]
    public void Eliminovat_jde_odkudkoliv()
    {
        // Neplatná rozjížďka se pozná i po potvrzení.
        foreach (var ze in Enum.GetValues<StavVysledku>())
            Assert.Null(Workflow.ProcNejde(ze, StavVysledku.Eliminovano, Kdokoliv));
    }

    [Fact]
    public void Nabidka_stavu_sedi_s_tim_co_zapis_pusti()
    {
        foreach (var spravce in new[] { Kdokoliv, Spravce })
            foreach (var ze in Enum.GetValues<StavVysledku>())
            {
                var nabidka = Workflow.MozneZ(ze, spravce).ToList();

                Assert.All(nabidka, na => Assert.Null(Workflow.ProcNejde(ze, na, spravce)));
                Assert.All(
                    Enum.GetValues<StavVysledku>().Where(na => na != ze && !nabidka.Contains(na)),
                    na => Assert.NotNull(Workflow.ProcNejde(ze, na, spravce)));
            }
    }

    [Theory]
    [InlineData(StavVysledku.Navrzeno, Role.Organizator)]
    [InlineData(StavVysledku.Schvaleno, Role.Rozhodci)]
    [InlineData(StavVysledku.KRevizi, Role.Rozhodci)]
    [InlineData(StavVysledku.Potvrzeno, Role.Spravce)]
    public void Zapisuje_poradatel_schvaluje_rozhodci_potvrzuje_spravce(StavVysledku na, Role kdo)
    {
        Assert.Equal(kdo, Workflow.KdoSmi(StavVysledku.Navrzeno, na));
    }

    /// <summary>
    /// <b>Zrušit rozjížďku smí pořadatel, dokud je zápis otevřený</b>
    /// (Filip, 16. 10. 2026). „Nefouká, rušíme" je rozhodnutí na vodě;
    /// jakmile jsou čísla podepsaná, je to zásah do poháru a patří
    /// rozhodčímu.
    /// </summary>
    [Theory]
    [InlineData(StavVysledku.Navrzeno, Role.Organizator)]
    [InlineData(StavVysledku.KRevizi, Role.Organizator)]
    [InlineData(StavVysledku.Schvaleno, Role.Rozhodci)]
    [InlineData(StavVysledku.Potvrzeno, Role.Rozhodci)]
    public void Rusi_poradatel_dokud_jsou_cisla_rozepsana(StavVysledku ze, Role kdo)
    {
        Assert.Equal(kdo, Workflow.KdoSmi(ze, StavVysledku.Eliminovano));
    }

    /// <summary>
    /// Zpátky z eliminace rozhoduje rozhodčí: zrušená rozjížďka není
    /// otevřený zápis. Filipova věta tenhle směr neřeší — je to dopočet
    /// z ní, a ta opatrnější strana: co rozhodčí vyndal, ať pořadatel
    /// nevrací.
    /// </summary>
    [Fact]
    public void Z_eliminace_vraci_rozhodci()
    {
        foreach (var na in Enum.GetValues<StavVysledku>().Where(s => s != StavVysledku.Eliminovano))
            Assert.Equal(Role.Rozhodci, Workflow.KdoSmi(StavVysledku.Eliminovano, na));
    }

    [Theory]
    [InlineData(StavVysledku.Navrzeno, Role.Organizator)]
    [InlineData(StavVysledku.KRevizi, Role.Organizator)]
    [InlineData(StavVysledku.Schvaleno, Role.Rozhodci)]
    [InlineData(StavVysledku.Potvrzeno, Role.Rozhodci)]
    [InlineData(StavVysledku.Eliminovano, Role.Rozhodci)]
    public void Do_poharu_zaradi_poradatel_dokud_jsou_cisla_rozepsana(StavVysledku stav, Role kdo)
    {
        // Na vodě se podle podmínek pozná, jestli se rozjížďka počítá —
        // a zakládá ji pořadatel. U podepsaných čísel je to zásah do poháru
        // a patří rozhodčímu.
        Assert.Equal(kdo, Workflow.KdoSmiDoSerie(stav));
    }

    [Fact]
    public void Zapsat_a_schvalit_nesmi_tentyz_clovek()
    {
        // Jinak je schválení jen druhé kliknutí téhož. Organizátor zapíše,
        // ale ověřit ani schválit nesmí; rozhodčí naopak nezapisuje.
        var organizator = new[] { new UdeleneRole(Role.Organizator, 1, 7) };
        var rozhodci = new[] { new UdeleneRole(Role.Rozhodci, 1) };

        var zNavrhu = (StavVysledku na) => new Pozadavek(
            Workflow.KdoSmi(StavVysledku.Navrzeno, na), 1, 7);

        Assert.True(Prava.Smi(organizator, zNavrhu(StavVysledku.Navrzeno)));
        Assert.False(Prava.Smi(organizator, zNavrhu(StavVysledku.Schvaleno)));

        Assert.True(Prava.Smi(rozhodci, zNavrhu(StavVysledku.Schvaleno)));
        Assert.False(Prava.Smi(rozhodci, zNavrhu(StavVysledku.Navrzeno)));

        // Potvrdit nesmí ani jeden — to je správcův podpis.
        Assert.False(Prava.Smi(organizator, zNavrhu(StavVysledku.Potvrzeno)));
        Assert.False(Prava.Smi(rozhodci, zNavrhu(StavVysledku.Potvrzeno)));

        // Zrušit rozepsanou rozjížďku smí pořadatel podle role — a od
        // 3. 12. 2026 i rozhodčí, druhou cestou vedle role: Miloš startuje
        // skoro celý pohár a role pořadatele u každé regaty nemá.
        Assert.True(Prava.Smi(organizator, zNavrhu(StavVysledku.Eliminovano)));
        Assert.False(Prava.Smi(rozhodci, zNavrhu(StavVysledku.Eliminovano)));
        Assert.True(Workflow.ZrusitSmiIRozhodci(StavVysledku.Navrzeno, StavVysledku.Eliminovano));
        Assert.True(Workflow.ZrusitSmiIRozhodci(StavVysledku.KRevizi, StavVysledku.Eliminovano));
        // Jen zrušení rozepsané, nic jiného: podepsanou ruší rozhodčí rolí
        // a zápis mu dál nepatří.
        Assert.False(Workflow.ZrusitSmiIRozhodci(StavVysledku.Potvrzeno, StavVysledku.Eliminovano));
        Assert.False(Workflow.ZrusitSmiIRozhodci(StavVysledku.KRevizi, StavVysledku.Navrzeno));
        Assert.False(Workflow.ZrusitSmiIRozhodci(StavVysledku.Eliminovano, StavVysledku.Navrzeno));

        // Opravený zápis vrátí z revize do návrhu i rozhodčí (konzilium
        // 4. 12. 2026) — jinak oprava po protestu čekala na pořadatele.
        // Jen tenhle krok: ze zrušené zpátky nevrací touhle cestou.
        Assert.False(Prava.Smi(rozhodci, new Pozadavek(
            Workflow.KdoSmi(StavVysledku.KRevizi, StavVysledku.Navrzeno), 1, 10)));
        Assert.True(Workflow.RozhodciSmiNavic(StavVysledku.KRevizi, StavVysledku.Navrzeno));
        Assert.False(Workflow.RozhodciSmiNavic(StavVysledku.Eliminovano, StavVysledku.Navrzeno));
        Assert.False(Workflow.RozhodciSmiNavic(StavVysledku.Schvaleno, StavVysledku.Navrzeno));

        // Pohár u rozepsané přepne i rozhodčí — kdo zakládá, opravuje;
        // u podepsané rozhoduje rolí (KdoSmiDoSerie) jako dřív.
        Assert.True(Workflow.DoSerieSmiIRozhodci(StavVysledku.Navrzeno));
        Assert.False(Workflow.DoSerieSmiIRozhodci(StavVysledku.Schvaleno));
        Assert.True(Workflow.SmiOhlasitRozjizdku(poradatelZastavky: false, rozhodciRocniku: true));
        Assert.False(Workflow.SmiOhlasitRozjizdku(poradatelZastavky: false, rozhodciRocniku: false));

        // U podepsaných naopak.
        var zPotvrzeneho = new Pozadavek(
            Workflow.KdoSmi(StavVysledku.Potvrzeno, StavVysledku.Eliminovano), 1, 7);
        Assert.False(Prava.Smi(organizator, zPotvrzeneho));
        Assert.True(Prava.Smi(rozhodci, zPotvrzeneho));
    }

    [Fact]
    public void Eliminovana_rozjizdka_neplati_nikde()
    {
        // Rozdíl proti `DoSerie`: ta bere body jen poháru, ve výsledku
        // závodu rozjížďka platí dál.
        Assert.False(Workflow.Plati(StavVysledku.Eliminovano));

        foreach (var stav in Enum.GetValues<StavVysledku>().Where(s => s != StavVysledku.Eliminovano))
            Assert.True(Workflow.Plati(stav));
    }

    /// <summary>
    /// <b>Zrušení se nesmí stát bez důvodu</b> (nálezy R13 a R17
    /// oponentury rozhodčího, 28. 10. 2026). Zrušená rozjížďka mizí
    /// z poháru, takže se bude vysvětlovat — a ZPJ 32.1 má pro zrušení po
    /// startu čtyři různé příčiny. *„Nefouká, rušíme"* a *„vytlačili je
    /// z čáry, rušíme"* vypadaly v zápisu stejně, přitom druhé z toho je
    /// náprava, o které se vede spor.
    /// </summary>
    [Fact]
    public void Zruseni_vyzaduje_duvod()
    {
        Assert.NotNull(Workflow.ProcNejdeBezDuvodu(StavVysledku.Eliminovano, null));
        Assert.NotNull(Workflow.ProcNejdeBezDuvodu(StavVysledku.Eliminovano, "   "));
        Assert.Null(Workflow.ProcNejdeBezDuvodu(StavVysledku.Eliminovano, "Nefoukalo, zrušeno."));
    }

    /// <summary>
    /// Hláška u zrušení má připomenout, že příčiny jsou čtyři — jinak se
    /// napíše „zrušeno" a rozdíl mezi počasím a nápravou zmizí stejně
    /// jako dřív.
    /// </summary>
    [Fact]
    public void Hlaska_u_zruseni_pripomina_ctyri_priciny()
    {
        var hlaska = Workflow.ProcNejdeBezDuvodu(StavVysledku.Eliminovano, null);

        Assert.Contains("32.1", hlaska);
        Assert.Contains("mizí tím z poháru", hlaska, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>
    /// <b>Zrušená se vrací jen ze dvou důvodů</b> (VY6): omyl v zápisu,
    /// nebo rozhodnutí komise s větou. Ostatních přechodů se to netýká.
    /// </summary>
    [Theory]
    [InlineData(StavVysledku.Eliminovano, null, "protože", false)]
    [InlineData(StavVysledku.Eliminovano, VraceniZrusene.OmylVZapisu, null, true)]
    [InlineData(StavVysledku.Eliminovano, VraceniZrusene.RozhodlaKomise, "  ", false)]
    [InlineData(StavVysledku.Eliminovano, VraceniZrusene.RozhodlaKomise, "č. 3", true)]
    [InlineData(StavVysledku.KRevizi, null, null, true)]
    public void Zrusena_se_vraci_jen_ze_dvou_duvodu(
        StavVysledku ze, VraceniZrusene? vraceni, string? duvod, bool jde) =>
        Assert.Equal(jde, Workflow.ProcNejdeVratitZrusenou(ze, StavVysledku.Navrzeno, vraceni, duvod) is null);

    /// <summary>
    /// Ostatní stupně důvod nechtějí — byl by to formulářový krok navíc
    /// u úkonu, který se dělá jedním kliknutím.
    /// </summary>
    [Theory]
    [InlineData(StavVysledku.Schvaleno)]
    [InlineData(StavVysledku.Potvrzeno)]
    [InlineData(StavVysledku.Navrzeno)]
    public void Ostatni_stupne_duvod_nechteji(StavVysledku na)
    {
        Assert.Null(Workflow.ProcNejdeBezDuvodu(na, null));
    }

    /// <summary>
    /// Nejetou ani jedoucí rozjížďku nejde zamknout ani potvrdit — karta
    /// jinak ukázala „ohlášená" vedle „potvrzeno". Revize a zrušení jdou dál.
    /// </summary>
    [Theory]
    [InlineData(StavRozjizdky.Planovana, StavVysledku.Schvaleno, true)]
    [InlineData(StavRozjizdky.Planovana, StavVysledku.Potvrzeno, true)]
    [InlineData(StavRozjizdky.Probiha, StavVysledku.Schvaleno, true)]
    [InlineData(StavRozjizdky.Dokoncena, StavVysledku.Schvaleno, false)]
    [InlineData(StavRozjizdky.Dokoncena, StavVysledku.Potvrzeno, false)]
    [InlineData(StavRozjizdky.Planovana, StavVysledku.Eliminovano, false)]
    [InlineData(StavRozjizdky.Planovana, StavVysledku.KRevizi, false)]
    [InlineData(StavRozjizdky.Probiha, StavVysledku.Navrzeno, false)]
    public void NedojetaSeNezamkne(StavRozjizdky stav, StavVysledku na, bool odmitne) =>
        Assert.Equal(odmitne, Workflow.ProcNejdeNedojeta(stav, na) is not null);
}
