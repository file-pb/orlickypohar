namespace OrlickyPohar.Api.Features.Appka;

/// <summary>
/// Jedna aktualizace JavaScriptu, kterou CI publikovalo do kanálu Expa.
/// <para>
/// <b>Proč to existuje.</b> Bez tohohle záznamu server neví, co je pro
/// který telefon nejnovější, a přehled flotily by nepoznal telefon, kterému
/// se aktualizace ztratila, od telefonu, který je aktuální. Je to dvojče
/// <see cref="VydaniAppky"/>: to říká, jaký balíček leží v obchodě, tohle,
/// co k němu doteklo po síti.
/// </para>
/// <para>
/// <b>Zapisuje to CI</b> po každé publikaci, stejným tokenem jako vydání
/// (<c>Appka:Token</c>). Přirozený klíč je platforma × kanál × otisk ×
/// aktualizace: opakované odeslání téhož nic nezdvojí.
/// </para>
/// <para>
/// <b>A znovu při každém běhu</b> (27. 11. 2026): úloha <c>aktualizace-appky</c>
/// pošle, co kanál pro dnešní otisk vydává. Zápis, který po publikaci selhal,
/// se tak doplní, a záznam vznikne i pro aktualizaci, kterou do kanálu vrátil
/// člověk (<c>eas update:rollback</c> vydá starou skupinu pod novým ID se
/// starým commitem). Proto poslední zápis nemusí nést nejnovější commit —
/// ten si CI hledá podle historie gitu (<c>GET /appka/publikace</c>).
/// </para>
/// <para>
/// <b>Co kanál vydává teď, pozná přehled podle <see cref="VidenoV"/></b>
/// (5. 12. 2026), ne podle času publikace — identifikátory jsou náhodné
/// a pořadí nenesou. Opakovaný zápis čas prvního nechává, ale „naposledy
/// viděno" posune: CI posílá jen to, co kanál právě vydává, takže po
/// <c>eas update:delete</c> nebo <c>rollback</c> se vrácená aktualizace
/// nejbližším dorovnáním zase stane poslední.
/// </para>
/// <para>
/// <b>Pozdní opakování starého zápisu to nerozbije</b>, protože úloha
/// <c>aktualizace-appky</c> běží jen na špici mainu a jedna naráz
/// (vlastní skupina souběhu): čtení kanálu a zápis z jednoho běhu se
/// s publikací jiného běhu nepřekryjí.
/// </para>
/// </summary>
public class PublikaceAppky
{
    public int Id { get; set; }

    /// <summary><c>android</c> nebo <c>ios</c>.</summary>
    public required string Platforma { get; set; }

    /// <summary>Kanál Expa, do kterého aktualizace šla (<c>preview</c>, <c>production</c>).</summary>
    public required string Kanal { get; set; }

    /// <summary>Otisk nativní části, pro který aktualizace je (<c>runtimeVersion</c>).</summary>
    public required string Otisk { get; set; }

    /// <summary>Identifikátor aktualizace, jak ho telefon hlásí v <c>X-Appka-Verze</c>.</summary>
    public Guid Aktualizace { get; set; }

    /// <summary>Commit, ze kterého aktualizace je. Jen pro dohledání.</summary>
    public string? Commit { get; set; }

    /// <summary>Kdy přišel první zápis, v UTC.</summary>
    public DateTimeOffset PublikovanoV { get; set; }

    /// <summary>
    /// Kdy CI tuhle aktualizaci v kanálu vidělo naposledy, v UTC — poslední
    /// zápis téhož, nový i opakovaný. <c>null</c> u řádků zapsaných dřív, než
    /// sloupec vznikl; pak platí <see cref="PublikovanoV"/>.
    /// </summary>
    public DateTimeOffset? VidenoV { get; set; }
}
