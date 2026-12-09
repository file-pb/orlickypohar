using System.Net;
using System.Net.Mail;

namespace OrlickyPohar.Api.Features.Upozorneni;

/// <summary>
/// Odeslání e-mailu přes SMTP.
///
/// <para>
/// <b>Táž schránka jako identita</b> — <c>orlickypohar@klihovka.cz</c> na
/// <c>smtp.zoner.com:587</c>, odkud Zitadel posílá ověření a obnovu hesla.
/// Kontejnery smějí ven jen na tenhle jeden cíl (výjimka v
/// <c>platform/scripts/egress.sh</c>) a spojení na Zoner mají společný strop
/// 30 za hodinu. Lodí je kolem třiceti a zpráva o přihlášce jde po klepnutí
/// pořadatele, takže se do něj vejde; kdyby někdy nestačil, zahozená
/// spojení jsou v logu egressu, ne tady.
/// </para>
/// <para>
/// <b>Bez hesla je pošta vypnutá, ne rozbitá.</b> Heslo je tajemství
/// v <c>/run/secrets/Upozorneni__SmtpHeslo</c>; prázdný soubor znamená
/// „neposílat". E-maily pak <b>čekají ve frontě</b> a nepočítají se jim
/// pokusy — odejdou, až heslo přibude. Zahodit je by bylo horší: kapitán,
/// kterému vrátili přihlášku, se to má dozvědět i o den později.
/// </para>
/// <para>
/// <c>System.Net.Mail</c>, ne MailKit: na jeden prostý textový e-mail přes
/// STARTTLS stačí, a závislost navíc by nic nepřinesla.
/// </para>
/// </summary>
public class Posta(IConfiguration konfigurace)
{
    private string? Host => Hodnota("Upozorneni:SmtpHost");
    private string? Heslo => Hodnota("Upozorneni:SmtpHeslo");
    private string? Uzivatel => Hodnota("Upozorneni:SmtpUzivatel");
    private int Port => konfigurace.GetValue("Upozorneni:SmtpPort", 587);
    private string? Od => Hodnota("Upozorneni:SmtpOd") ?? Uzivatel;

    /// <summary>Dá se posílat? Bez hostitele, hesla a odesílatele ne.</summary>
    public virtual bool Zapnuto => Host is not null && Heslo is not null && Od is not null;

    /// <summary>
    /// Kam vede odkaz v e-mailu. <b>Doplňuje se až při odeslání</b>, stejně
    /// jako appka skládá cestu push zprávy se svou doménou: uložená adresa by
    /// zprávu svázala s jedním prostředím.
    /// </summary>
    private string Web => (Hodnota("Upozorneni:WebAdresa") ?? "https://orlickypohar.klihovka.cz").TrimEnd('/');

    /// <summary>Tělo e-mailu: zpráva, odkaz a podpis. Veřejné kvůli testům.</summary>
    public string Telo(string text, string? cesta) =>
        text + "\n\n"
        + (cesta is null ? "" : $"Podrobnosti: {Web}{cesta}\n\n")
        + "Orlický pohár — zpráva odešla automaticky.";

    public virtual async Task PosliAsync(string komu, string predmet, string text, string? cesta, CancellationToken ct)
    {
        using var zprava = new MailMessage(new MailAddress(Od!, "Orlický pohár"), new MailAddress(komu))
        {
            Subject = predmet,
            Body = Telo(text, cesta),
            IsBodyHtml = false,
            BodyEncoding = System.Text.Encoding.UTF8,
            SubjectEncoding = System.Text.Encoding.UTF8,
        };
        using var klient = new SmtpClient(Host, Port)
        {
            // Na 587 je to STARTTLS; implicitní TLS (465) Hetzner blokuje.
            EnableSsl = true,
            Credentials = new NetworkCredential(Uzivatel ?? Od, Heslo),
            Timeout = 30_000,
        };
        await klient.SendMailAsync(zprava, ct);
    }

    private string? Hodnota(string klic) =>
        konfigurace[klic]?.Trim() is { Length: > 0 } h ? h : null;
}
