using OrlickyPohar.Api.Features.Trenink;

namespace OrlickyPohar.Api.Tests;

/// <summary>
/// Kdy se trénovací ročník nuluje. Čistý test bez databáze — počítá se
/// pražský čas, a přechod letního času je přesně to místo, kde by pevných
/// 24 hodin úlohu posunulo o hodinu a nikdo by si toho nevšiml.
/// </summary>
public class NocniNulovaniTests
{
    [Fact]
    public void Pred_treti_ranni_se_ceka_do_dneska()
    {
        // 1:00 pražského času = 0:00 UTC.
        var ted = new DateTimeOffset(2027, 5, 15, 0, 0, 0, TimeSpan.Zero);
        Assert.Equal(TimeSpan.FromHours(1), NocniNulovani.DoDalsiho(ted));
    }

    [Fact]
    public void Po_treti_ranni_se_ceka_do_zitrka()
    {
        // 4:00 pražského = 2:00 UTC, do další třetí zbývá 23 hodin.
        var ted = new DateTimeOffset(2027, 5, 15, 2, 0, 0, TimeSpan.Zero);
        Assert.Equal(TimeSpan.FromHours(23), NocniNulovani.DoDalsiho(ted));
    }

    /// <summary>
    /// V noci na 28. 3. 2027 se v Česku přechází na letní čas: ve dvě se
    /// posune na tři. Ze třiadvacáté hodiny předchozího dne proto do třetí
    /// zbývají tři hodiny, ne čtyři.
    /// </summary>
    [Fact]
    public void Prechod_na_letni_cas_neposune_nulovani_o_hodinu()
    {
        var ted = new DateTimeOffset(2027, 3, 27, 22, 0, 0, TimeSpan.Zero);
        Assert.Equal(TimeSpan.FromHours(3), NocniNulovani.DoDalsiho(ted));
    }
}
