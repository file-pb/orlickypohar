using OrlickyPohar.Api.Features.Lode;

namespace OrlickyPohar.Api.Tests;

/// <summary>Kontakty kapitánů: kontrola a historie. Čisté funkce.</summary>
public class KontaktyTests
{
    private static readonly DateTimeOffset Ted = new(2026, 9, 17, 10, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Prihlaska_chce_aspon_jeden_kontakt()
    {
        Assert.NotNull(Kontakty.ProcNejde(null, " ", povinny: true));
        Assert.Null(Kontakty.ProcNejde(null, "+420 777 123 456", povinny: true));
        Assert.Null(Kontakty.ProcNejde("kapitan@example.cz", null, povinny: true));
        Assert.Null(Kontakty.ProcNejde(null, null, povinny: false));
    }

    [Theory]
    [InlineData("kapitan", null)]
    [InlineData(null, "123")]
    [InlineData(null, "777 abc 456")]
    public void Nesmysl_v_kontaktu_neprojde(string? email, string? telefon)
    {
        Assert.NotNull(Kontakty.ProcNejde(email, telefon, povinny: false));
    }

    [Fact]
    public void Prvni_kontakt_se_ulozi()
    {
        var novy = Kontakty.Novy(null, " kapitan@example.cz ", "777123456", Ted, ucastId: 5);

        Assert.NotNull(novy);
        Assert.Equal(("kapitan@example.cz", "777123456", 5), (novy.Email, novy.Telefon, novy.UcastId));
    }

    [Fact]
    public void Stejny_kontakt_nepribude()
    {
        var posledni = new KontaktOsoby { Email = "Kapitan@Example.cz", Telefon = "777123456" };

        Assert.Null(Kontakty.Novy(posledni, "kapitan@example.cz", "777123456", Ted, null));
    }

    [Fact]
    public void Zmena_pribude_a_prazdne_pole_si_nechava_stary_udaj()
    {
        var posledni = new KontaktOsoby { Email = "stary@example.cz", Telefon = "777123456" };

        var novy = Kontakty.Novy(posledni, null, "608 000 111", Ted, null);

        Assert.NotNull(novy);
        Assert.Equal(("stary@example.cz", "608 000 111"), (novy.Email, novy.Telefon));
    }

    [Theory]
    [InlineData("2027-06-01T12:00:00Z", "2025-12-31T23:00:00Z")]
    [InlineData("2028-01-01T12:00:00Z", "2026-12-31T23:00:00Z")]
    // Pražský Silvestr ve 23:30 je ještě rok 2027…
    [InlineData("2027-12-31T22:30:00Z", "2025-12-31T23:00:00Z")]
    // …a v 00:30 už 2028, přestože v UTC je pořád 31. 12.
    [InlineData("2027-12-31T23:30:00Z", "2026-12-31T23:00:00Z")]
    public void Kontakty_se_drzi_do_konce_nasledujici_sezony(string ted, string hranice)
    {
        // Kontakt z roku 2026 vydrží celý rok 2027; 1. 1. 2028 už je starý.
        // Rok i půlnoc jsou pražské, mez v UTC (pražská půlnoc = 23:00 UTC).
        Assert.Equal(DateTimeOffset.Parse(hranice),
            Kontakty.SmazatStarsiNez(DateTimeOffset.Parse(ted)));
    }
}
