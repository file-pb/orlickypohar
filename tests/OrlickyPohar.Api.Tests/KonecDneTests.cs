using OrlickyPohar.Api.Features.Spolecne;
using OrlickyPohar.Api.Features.Zavody;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// <b>Jedeme do přístavu</b> — čistá pravidla konce závodního dne
/// (<see cref="KonecDne"/>). Bez databáze.
/// <para>
/// Časy jsou v UTC a schválně kolem pražské půlnoci: v létě je to
/// 22:00 UTC, v zimě 23:00 — a právě tam se „dnes“ serveru a lidí rozchází.
/// </para>
/// </summary>
public class KonecDneTests
{
    // Sobota 15. 5. 2027, 14:00 v Praze (letní čas, UTC+2).
    private static readonly DateTimeOffset Odpoledne = new(2027, 5, 15, 12, 0, 0, TimeSpan.Zero);
    private const int Procedura = 5;

    private static RozjizdkaPriKonciDne R(
        StavRozjizdky stav, DateTimeOffset? startV = null, DateTimeOffset? opakovac = null, bool vysledky = false) =>
        new(3, stav, startV, opakovac, vysledky);

    private static NalozeniPriKonciDne Roztrid(RozjizdkaPriKonciDne r) =>
        KonecDne.Roztrid(r, Odpoledne, Procedura);

    // ---- co se s kterou rozjížďkou stane ---------------------------------------

    [Fact]
    public void Dojeta_a_zrusena_se_konce_dne_netykaji()
    {
        Assert.Equal(NalozeniPriKonciDne.Netyka, Roztrid(R(StavRozjizdky.Dokoncena)));
        Assert.Equal(NalozeniPriKonciDne.Netyka, Roztrid(R(StavRozjizdky.Zrusena)));
    }

    [Fact]
    public void Ohlasena_bez_casu_a_bez_vysledku_ceka()
    {
        Assert.Equal(NalozeniPriKonciDne.Cekajici, Roztrid(R(StavRozjizdky.Planovana)));
    }

    [Fact]
    public void Planovany_cas_pred_procedurou_je_porad_cekani()
    {
        // Start za dvacet minut, procedura pět: ještě nic neběží.
        Assert.Equal(NalozeniPriKonciDne.Cekajici,
            Roztrid(R(StavRozjizdky.Planovana, Odpoledne.AddMinutes(20))));
    }

    [Fact]
    public void Bezici_procedura_konec_dne_zastavi()
    {
        Assert.Equal(NalozeniPriKonciDne.Procedura,
            Roztrid(R(StavRozjizdky.Planovana, Odpoledne.AddMinutes(4))));
        Assert.Equal(NalozeniPriKonciDne.Procedura,
            Roztrid(R(StavRozjizdky.Planovana, Odpoledne.AddMinutes(Procedura))));
    }

    [Fact]
    public void Visici_opakovac_konec_dne_zastavi()
    {
        Assert.Equal(NalozeniPriKonciDne.Opakovac,
            Roztrid(R(StavRozjizdky.Planovana, opakovac: Odpoledne.AddMinutes(-2))));
    }

    [Fact]
    public void Jedouci_rozjizdka_konec_dne_zastavi()
    {
        Assert.Equal(NalozeniPriKonciDne.Jede,
            Roztrid(R(StavRozjizdky.Probiha, Odpoledne.AddMinutes(-40))));
    }

    [Fact]
    public void Start_ktery_appka_prave_hlasi_je_jizda()
    {
        // Odpočet doběhl před pěti minutami a server o startu ještě neví.
        Assert.Equal(NalozeniPriKonciDne.Jede,
            Roztrid(R(StavRozjizdky.Planovana, Odpoledne.AddMinutes(-5))));
    }

    [Fact]
    public void Nepotvrzeny_start_a_zapomenuta_jizda_jen_zbyvaji()
    {
        // Start před hodinou, o kterém server nikdy neslyšel: nedá se
        // poznat od plánu, který se nejel — a panel ho už neukazuje.
        Assert.Equal(NalozeniPriKonciDne.Zbyla,
            Roztrid(R(StavRozjizdky.Planovana, Odpoledne.AddHours(-1))));
        Assert.Equal(NalozeniPriKonciDne.Zbyla,
            Roztrid(R(StavRozjizdky.Probiha, Odpoledne.AddHours(-31))));
    }

    [Fact]
    public void Prepis_papiru_se_neodklada()
    {
        Assert.Equal(NalozeniPriKonciDne.Zbyla, Roztrid(R(StavRozjizdky.Planovana, vysledky: true)));
    }

    [Fact]
    public void Vety_odmitnuti_rikaji_cislo_a_co_udelat()
    {
        Assert.Contains("odlož", KonecDne.ProcNejdeKvuliRozjizdce(4, NalozeniPriKonciDne.Procedura));
        Assert.Contains("svěs", KonecDne.ProcNejdeKvuliRozjizdce(4, NalozeniPriKonciDne.Opakovac));
        Assert.Contains("Rozjížďka 4", KonecDne.ProcNejdeKvuliRozjizdce(4, NalozeniPriKonciDne.Jede));
        Assert.Null(KonecDne.ProcNejdeKvuliRozjizdce(4, NalozeniPriKonciDne.Cekajici));
        Assert.Null(KonecDne.ProcNejdeKvuliRozjizdce(4, NalozeniPriKonciDne.Zbyla));
    }

    // ---- den regaty v pražském čase ---------------------------------------------

    [Fact]
    public void Den_regaty_se_pocita_v_Praze()
    {
        var sobota = new DateOnly(2027, 5, 15);
        // 22:30 UTC v pátek je v Praze už sobota 0:30.
        var patekUtc = new DateTimeOffset(2027, 5, 14, 22, 30, 0, TimeSpan.Zero);

        Assert.True(KonecDne.JeDenRegaty(sobota, null, patekUtc, oknoBezi: false));
        Assert.False(KonecDne.JeDenRegaty(sobota, null, patekUtc.AddHours(-1), oknoBezi: false));
    }

    [Fact]
    public void Vicedenni_regata_a_bezici_okno()
    {
        var sobota = new DateOnly(2027, 8, 14);
        var nedele = new DateOnly(2027, 8, 15);
        var sobotaOdpoledne = new DateTimeOffset(2027, 8, 14, 12, 0, 0, TimeSpan.Zero);
        var pondeli = new DateTimeOffset(2027, 8, 16, 1, 0, 0, TimeSpan.Zero);

        Assert.True(KonecDne.JeDenRegaty(sobota, nedele, sobotaOdpoledne, oknoBezi: false));
        Assert.False(KonecDne.JePosledniDen(sobota, nedele, sobotaOdpoledne));
        Assert.True(KonecDne.JePosledniDen(sobota, nedele, sobotaOdpoledne.AddDays(1)));

        // Dvacetičtyřhodinovka přetéká: okno rozhoduje i po vypsaném dni.
        Assert.False(KonecDne.JeDenRegaty(sobota, nedele, pondeli, oknoBezi: false));
        Assert.True(KonecDne.JeDenRegaty(sobota, nedele, pondeli, oknoBezi: true));
    }

    [Fact]
    public void Ukoncit_jde_jen_vypsanou_regatu_poharu_v_den_regaty()
    {
        Assert.Null(KonecDne.ProcNejde(StavZavodu.Vypsany, DruhZastavky.Pohar, denRegaty: true));
        Assert.Null(KonecDne.ProcNejde(StavZavodu.Odjety, DruhZastavky.Pohar, denRegaty: true));
        Assert.NotNull(KonecDne.ProcNejde(StavZavodu.Zruseny, DruhZastavky.Pohar, denRegaty: true));
        Assert.NotNull(KonecDne.ProcNejde(StavZavodu.Potvrzeny, DruhZastavky.Pohar, denRegaty: true));
        Assert.NotNull(KonecDne.ProcNejde(StavZavodu.Vypsany, DruhZastavky.Akce, denRegaty: true));
        Assert.NotNull(KonecDne.ProcNejde(StavZavodu.Vypsany, DruhZastavky.Pohar, denRegaty: false));
    }

    // ---- platnost -----------------------------------------------------------

    [Fact]
    public void Pro_dnesek_plati_do_prazske_pulnoci()
    {
        var pulnoc = new DateTimeOffset(2027, 5, 15, 22, 0, 0, TimeSpan.Zero); // letní čas

        Assert.Equal(pulnoc, KonecDne.PlatiDo(Odpoledne, regataKonci: false));
        Assert.True(KonecDne.Plati(Odpoledne, false, null, pulnoc.AddSeconds(-1)));
        Assert.False(KonecDne.Plati(Odpoledne, false, null, pulnoc));
    }

    [Fact]
    public void V_zime_je_pulnoc_o_hodinu_pozdeji()
    {
        var prosinec = new DateTimeOffset(2027, 12, 11, 13, 0, 0, TimeSpan.Zero);
        Assert.Equal(new DateTimeOffset(2027, 12, 11, 23, 0, 0, TimeSpan.Zero),
            KonecDne.PlatiDo(prosinec, regataKonci: false));
    }

    [Fact]
    public void Konec_regaty_pulnoci_nevyprsi()
    {
        Assert.Null(KonecDne.PlatiDo(Odpoledne, regataKonci: true));
        Assert.True(KonecDne.Plati(Odpoledne, true, null, Odpoledne.AddDays(10)));
    }

    [Fact]
    public void Novy_den_rozpravou_konec_prebije()
    {
        var rozpravaRano = Odpoledne.AddHours(-5);
        var rozpravaPoKonci = Odpoledne.AddHours(2);

        Assert.True(KonecDne.Plati(Odpoledne, true, rozpravaRano, Odpoledne.AddHours(3)));
        Assert.False(KonecDne.Plati(Odpoledne, true, rozpravaPoKonci, Odpoledne.AddHours(3)));
        Assert.False(KonecDne.Plati(Odpoledne, false, rozpravaPoKonci, Odpoledne.AddHours(3)));
        Assert.False(KonecDne.Plati(null, false, null, Odpoledne));
    }

    [Fact]
    public void Verejne_jen_kdyz_plati()
    {
        var verejny = KonecDne.Verejne(Odpoledne, DuvodKonceDne.NedostatekVetru, false, null, Odpoledne.AddMinutes(1));
        Assert.NotNull(verejny);
        Assert.Equal(Odpoledne + KonecDne.LhutaVraceni, verejny!.VratitDo);
        Assert.Null(KonecDne.Verejne(Odpoledne, null, false, null, Odpoledne.AddDays(1)));
    }

    // ---- vrácení a start po konci ----------------------------------------------

    [Fact]
    public void Vratit_jde_jen_ctvrt_hodiny()
    {
        Assert.Null(KonecDne.ProcNejdeVratit(Odpoledne, Odpoledne.AddMinutes(15)));
        Assert.NotNull(KonecDne.ProcNejdeVratit(Odpoledne, Odpoledne.AddMinutes(16)));
    }

    [Fact]
    public void Po_konci_dne_se_nestartuje()
    {
        var pozdeji = Odpoledne.AddMinutes(30);

        var veta = KonecDne.ProcNejdeStartovat(Odpoledne, false, null, pozdeji, pozdeji);
        Assert.NotNull(veta);
        Assert.Contains("Pro dnešek je konec", veta);

        // Podržený úkon z doby před koncem dne projde.
        Assert.Null(KonecDne.ProcNejdeStartovat(Odpoledne, false, null, Odpoledne.AddMinutes(-3), pozdeji));
        // Druhý den už konec neplatí.
        Assert.Null(KonecDne.ProcNejdeStartovat(Odpoledne, false, null, Odpoledne.AddDays(1), Odpoledne.AddDays(1)));
        // Nová rozprava ho přebije.
        Assert.Null(KonecDne.ProcNejdeStartovat(Odpoledne, true, Odpoledne.AddMinutes(20), pozdeji, pozdeji));
    }

    [Fact]
    public void Odmitnuti_startu_rika_jak_dal()
    {
        var chvili = Odpoledne.AddMinutes(5);
        Assert.Contains("Vzít zpět to jde do",
            KonecDne.ProcNejdeStartovat(Odpoledne, false, null, chvili, chvili));
        var pozde = Odpoledne.AddMinutes(40);
        Assert.Contains("rozpravou",
            KonecDne.ProcNejdeStartovat(Odpoledne, true, null, pozde, pozde));
    }

    // ---- okno, uzavření, práva --------------------------------------------------

    [Fact]
    public void Okno_se_zkrati_ale_neprodlouzi()
    {
        var vecer = Odpoledne.AddHours(6);
        Assert.Equal(Odpoledne + KonecDne.RezervaNaNavrat, KonecDne.ZkracenyKonec(vecer, Odpoledne));

        var zaChvili = Odpoledne.AddMinutes(30);
        Assert.Equal(zaChvili, KonecDne.ZkracenyKonec(zaChvili, Odpoledne));
    }

    [Fact]
    public void Regata_se_uzavre_jen_kdyz_konci_a_ma_venku_dojetou()
    {
        Assert.True(KonecDne.MaSeRegataUzavrit(StavZavodu.Vypsany, true, true));
        Assert.False(KonecDne.MaSeRegataUzavrit(StavZavodu.Vypsany, false, true));
        Assert.False(KonecDne.MaSeRegataUzavrit(StavZavodu.Vypsany, true, false));
        Assert.False(KonecDne.MaSeRegataUzavrit(StavZavodu.Odjety, true, true));
    }

    [Fact]
    public void Ukoncit_smi_poradatel_i_rozhodci_ale_nikdo_dalsi()
    {
        Assert.True(KonecDne.Smi(poradatelZastavky: true, rozhodciRocniku: false));
        Assert.True(KonecDne.Smi(poradatelZastavky: false, rozhodciRocniku: true));
        Assert.False(KonecDne.Smi(poradatelZastavky: false, rozhodciRocniku: false));
    }

    // ---- věty ---------------------------------------------------------------

    [Fact]
    public void Veta_rika_co_se_stalo()
    {
        var okno = Odpoledne + KonecDne.RezervaNaNavrat;

        var dnes = KonecDne.Veta(false, [4], [], [], okno, StavZavodu.Vypsany, maDojetou: true);
        Assert.StartsWith("Pro dnešek konec.", dnes);
        Assert.Contains("Rozjížďka 4 je odložená", dnes);
        Assert.Contains("Záznam tras doběhne v 15:30", dnes);

        var regata = KonecDne.Veta(true, [], [4, 5], [3], null, StavZavodu.Vypsany, maDojetou: false);
        Assert.StartsWith("Regata skončila.", regata);
        Assert.Contains("Rozjížďky 4 a 5 se nejely", regata);
        Assert.Contains("Rozjížďka 3 zůstala otevřená", regata);
        Assert.Contains("o zrušení nebo náhradním termínu", regata);

        Assert.Contains("Odjetá bude uznáním výsledků.",
            KonecDne.Veta(true, [], [], [], null, StavZavodu.Vypsany, maDojetou: true));
        Assert.Contains("Regata je odjetá",
            KonecDne.Veta(true, [], [], [], null, StavZavodu.Odjety, maDojetou: true));
    }

    [Fact]
    public void Vyrazeni_neni_zruseni_podle_32()
    {
        var duvod = KonecDne.DuvodVyrazeni(DuvodKonceDne.Pocasi);
        Assert.StartsWith("Nejela", duvod);
        Assert.Contains("AP nad A", duvod);
        Assert.Contains("Počasí", duvod);
    }

    [Fact]
    public void Prazska_pulnoc_po_okamziku()
    {
        Assert.Equal(new DateTimeOffset(2027, 5, 15, 22, 0, 0, TimeSpan.Zero), Praha.PulnocPo(Odpoledne));
        Assert.Equal(new DateOnly(2027, 5, 16), Praha.Den(new DateTimeOffset(2027, 5, 15, 22, 0, 0, TimeSpan.Zero)));
    }
}
