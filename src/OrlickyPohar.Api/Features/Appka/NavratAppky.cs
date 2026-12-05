namespace OrlickyPohar.Api.Features.Appka;

/// <summary>
/// Kanál vrátil telefony na vestavěný bundle (<c>eas update:roll-back-to-embedded</c>).
/// <para>
/// <b>Proč to existuje</b> (5. 12. 2026). Návrat na vestavěný bundle nemá
/// ID aktualizace, takže se do <see cref="PublikaceAppky"/> zapsat nedá.
/// Bez tohohle záznamu zůstávala v přehledu flotily poslední aktualizace
/// před návratem a telefony, které poslušně běží na vestavěném bundlu,
/// svítily jako pozadu.
/// </para>
/// <para>
/// <b>Zapisuje to dorovnání v CI</b>, když kanál pro dnešní otisk vydává
/// direktivu návratu. Přirozený klíč je platforma × kanál × otisk × čas
/// direktivy (<c>parameters.commitTime</c>); opakovaný zápis posune jen
/// <see cref="VidenoV"/>. Co kanál vydává teď, rozhoduje porovnání
/// s <see cref="PublikaceAppky.VidenoV"/>: novější vyhrává.
/// </para>
/// </summary>
public class NavratAppky
{
    public int Id { get; set; }

    /// <summary><c>android</c> nebo <c>ios</c>.</summary>
    public required string Platforma { get; set; }

    /// <summary>Kanál Expa, který telefony vrací.</summary>
    public required string Kanal { get; set; }

    /// <summary>Otisk nativní části (<c>runtimeVersion</c>), pro který direktiva platí.</summary>
    public required string Otisk { get; set; }

    /// <summary>Čas direktivy, jak ho vydává server aktualizací (<c>parameters.commitTime</c>), v UTC.</summary>
    public DateTimeOffset NavratV { get; set; }

    /// <summary>Kdy přišel první zápis, v UTC.</summary>
    public DateTimeOffset ZapsanoV { get; set; }

    /// <summary>Kdy CI direktivu v kanálu vidělo naposledy, v UTC.</summary>
    public DateTimeOffset VidenoV { get; set; }
}
