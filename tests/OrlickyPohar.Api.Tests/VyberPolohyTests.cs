using OrlickyPohar.Api.Features.Polohy;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Který telefon lodi má pravdu o její poloze — pravidlo 2b, jak ho
/// rozhodl Filip 9. 12. 2026 (závěr konzilia <c>posadka-na-regatu</c>).
/// Čisté funkce, bez databáze.
/// </summary>
public class VyberPolohyTests
{
    private static readonly DateTimeOffset T = new(2027, 5, 15, 10, 0, 0, TimeSpan.Zero);

    // Přístav na Orlíku; 0,001° zeměpisné šířky je zhruba 111 m.
    private const double Sirka = 49.5163, Delka = 14.1651;

    /// <summary>Telefon, který čtyři minuty hlásí po pěti vteřinách z jednoho místa.</summary>
    private static HlasTelefonu Telefon(
        int klic, int prednost = 0, double posunM = 0, TimeSpan? zpozdeni = null)
    {
        var konec = T - (zpozdeni ?? TimeSpan.Zero);
        var body = Enumerable.Range(0, 48)
            .Select(i => new BodHlasu(konec - TimeSpan.FromSeconds(5 * i), Sirka + posunM / 111_000, Delka))
            .ToList();
        return new HlasTelefonu(klic, prednost, body);
    }

    [Fact]
    public void Jediny_telefon_se_ukaze()
    {
        var v = VyberPolohy.Vyber([Telefon(1)], 200);
        Assert.Equal(1, v.UkazanyKlicId);
        Assert.False(v.Spor);
    }

    [Fact]
    public void Dva_telefony_blizko_sebe_spor_nejsou()
    {
        var v = VyberPolohy.Vyber([Telefon(1), Telefon(2, posunM: 30, zpozdeni: TimeSpan.FromSeconds(20))], 200);
        Assert.False(v.Spor);
        Assert.Equal(1, v.UkazanyKlicId);
    }

    [Fact]
    public void Ze_dvou_rozchazejicich_se_ma_pravdu_kapitan()
    {
        var v = VyberPolohy.Vyber([Telefon(1), Telefon(2, prednost: 1, posunM: 2000)], 200);
        Assert.Equal(VerdiktPolohy.Kapitan, v.Verdikt);
        Assert.Equal(2, v.UkazanyKlicId);
        Assert.Equal([1], v.Vyrazene);
    }

    [Fact]
    public void Kormidelnik_ma_prednost_pred_kapitanem()
    {
        var v = VyberPolohy.Vyber([Telefon(1, prednost: 1), Telefon(2, prednost: 2, posunM: 2000)], 200);
        Assert.Equal(2, v.UkazanyKlicId);
    }

    [Fact]
    public void Dva_rozchazejici_se_bez_kapitana_zustanou_nerozhodnuti()
    {
        var v = VyberPolohy.Vyber([Telefon(1), Telefon(2, posunM: 2000)], 200);
        Assert.Equal(VerdiktPolohy.Nerozhodnuto, v.Verdikt);
        Assert.Null(v.UkazanyKlicId);
    }

    [Fact]
    public void Ze_tri_se_vyradi_ten_jediny_jinde()
    {
        var v = VyberPolohy.Vyber([Telefon(1, posunM: 2000), Telefon(2), Telefon(3, posunM: 20)], 200);
        Assert.Equal(VerdiktPolohy.Vetsina, v.Verdikt);
        Assert.Contains(v.UkazanyKlicId, new int?[] { 2, 3 });
        Assert.Equal([1], v.Vyrazene);
    }

    [Fact]
    public void Vybocujici_kapitan_se_sam_neprepne()
    {
        var v = VyberPolohy.Vyber(
            [Telefon(1, prednost: 1, posunM: 2000), Telefon(2), Telefon(3, posunM: 20)], 200);
        Assert.Equal(VerdiktPolohy.KapitanVybocuje, v.Verdikt);
        Assert.Equal(1, v.UkazanyKlicId);
        Assert.Empty(v.Vyrazene);
        Assert.True(v.Spor);
    }

    [Fact]
    public void Mez_je_parametr()
    {
        var hlasy = new[] { Telefon(1), Telefon(2, prednost: 1, posunM: 300) };
        Assert.True(VyberPolohy.Vyber(hlasy, 200).Spor);
        Assert.False(VyberPolohy.Vyber(hlasy, 500).Spor);
    }

    [Fact]
    public void Jeden_ulet_GPS_spor_nevyhlasi()
    {
        // Telefon 2 je u lodi, jen poslední bod má o dva kilometry vedle.
        var spravny = Telefon(2, prednost: 0);
        var body = spravny.Body.ToList();
        body[0] = body[0] with { Sirka = Sirka + 0.018 };
        var v = VyberPolohy.Vyber([Telefon(1, prednost: 1), spravny with { Body = body }], 200);
        Assert.False(v.Spor);
    }

    [Fact]
    public void Odmlceny_telefon_nehlasuje()
    {
        var v = VyberPolohy.Vyber(
            [Telefon(1), Telefon(2, prednost: 1, posunM: 2000, zpozdeni: TimeSpan.FromMinutes(10))], 200);
        Assert.False(v.Spor);
        Assert.Equal(1, v.UkazanyKlicId);
    }

    [Fact]
    public void Vzdalenost_sedi_na_metry()
    {
        var a = new BodHlasu(T, 49.5163, 14.1651);
        var b = new BodHlasu(T, 49.5263, 14.1651);
        Assert.InRange(VyberPolohy.VzdalenostM(a, b), 1100, 1125);
    }
}
