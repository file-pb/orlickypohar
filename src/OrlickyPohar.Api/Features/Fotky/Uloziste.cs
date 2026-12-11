using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;

namespace OrlickyPohar.Api.Features.Fotky;

/// <summary>
/// Kam se soubory ukládají. Rozhraní je tu kvůli testům a kvůli tomu, že
/// úložiště nemusí být nastavené — ne kvůli výměně poskytovatele. Na to
/// stačí S3 protokol, který mluví R2 i všichni ostatní.
/// </summary>
public interface IUloziste
{
    /// <summary>Dá se do úložiště zapisovat? Bez klíčů se nahrávání nenabízí.</summary>
    bool Pripraveno { get; }

    /// <summary>Veřejná adresa, pod kterou jsou soubory vidět, nebo <c>null</c>.</summary>
    string? VerejnaAdresa { get; }

    /// <summary>
    /// Uloží soubor. <paramref name="cache"/> přepíše hlavičku
    /// <c>Cache-Control</c>; bez něj se soubor tváří jako nemněnný na rok,
    /// což platí pro fotky, ale ne pro dokumenty, které se dají odvolat.
    /// </summary>
    Task UlozAsync(string klic, byte[] data, string typ, CancellationToken ct, string? cache = null);

    /// <summary>
    /// Přečte soubor, nebo vrátí <c>null</c>, když tam není.
    /// <para>
    /// <b>K čemu je čtení, když mají soubory veřejnou adresu.</b> Fotky
    /// a směrnice jsou určené ven, takže si je prohlížeč stáhne z úložiště
    /// sám a aplikace je nikdy nečte. Hlasová odpověď rozhodčího
    /// z oponentury určená ven není a vydává ji API za přihlášením — veřejná
    /// adresa by platila napořád, i kdyby odkaz unikl z transkriptu.
    /// </para>
    /// </summary>
    Task<Stream?> CtiAsync(string klic, CancellationToken ct);

    /// <summary>Smaže soubor. Chybějící soubor není chyba.</summary>
    Task SmazAsync(string klic, CancellationToken ct);

    /// <summary>
    /// Krátkodobá podepsaná adresa ke čtení, nebo <c>null</c>, když to
    /// úložiště neumí. Pro soubory, které nejsou určené ven — přílohy
    /// protestu (12. 12. 2026). Prohlížeč i telefon si je stáhnou přímo
    /// z úložiště, API tím neteče video.
    /// <para>
    /// Výchozí implementace je tu kvůli testovacím úložištím, která
    /// podepisovat nepotřebují.
    /// </para>
    /// </summary>
    string? AdresaKeCteni(string klic, TimeSpan platnost) => null;

    /// <summary>
    /// Krátkodobá podepsaná adresa k nahrání jednoho souboru metodou PUT,
    /// nebo <c>null</c>. Video do 100 MB jde z telefonu rovnou do úložiště:
    /// přes proxy před API by narazilo na její strop těla požadavku.
    /// </summary>
    string? AdresaKZapisu(string klic, string typ, TimeSpan platnost) => null;

    /// <summary>Velikost uloženého souboru v bajtech, nebo <c>null</c>, když tam není.</summary>
    Task<long?> VelikostAsync(string klic, CancellationToken ct) => Task.FromResult<long?>(null);
}

/// <summary>
/// Nastavení úložiště, sekce <c>Fotky</c>.
/// <para>
/// Adresa endpointu, bucket a veřejná adresa jsou v prostředí — nic z toho
/// není tajemství. <b>Klíče jsou v <c>/run/secrets</c></b>
/// (<c>Fotky__KlicId</c>, <c>Fotky__Klic</c>), jako každé tajemství.
/// </para>
/// </summary>
public class FotkyNastaveni
{
    /// <summary>S3 endpoint, u R2 <c>https://&lt;účet&gt;.eu.r2.cloudflarestorage.com</c>.</summary>
    public string? Endpoint { get; set; }

    public string? Bucket { get; set; }

    /// <summary>Odkud soubory čte prohlížeč, třeba <c>https://orlickypohar-foto.klihovka.cz</c>.</summary>
    public string? VerejnaAdresa { get; set; }

    public string? KlicId { get; set; }
    public string? Klic { get; set; }

    public bool Uplne =>
        !string.IsNullOrWhiteSpace(Endpoint) && !string.IsNullOrWhiteSpace(Bucket)
        && !string.IsNullOrWhiteSpace(VerejnaAdresa)
        && !string.IsNullOrWhiteSpace(KlicId) && !string.IsNullOrWhiteSpace(Klic);
}

/// <summary>
/// Úložiště přes S3 protokol. Nastavené na Cloudflare R2, ale nic v něm
/// na R2 nezávisí kromě dvou přepínačů níž, které ostatním nevadí.
/// </summary>
public sealed class S3Uloziste(IAmazonS3 s3, FotkyNastaveni nastaveni) : IUloziste
{
    public bool Pripraveno => true;

    public string? VerejnaAdresa => nastaveni.VerejnaAdresa;

    public static IAmazonS3 Klient(FotkyNastaveni n) =>
        new AmazonS3Client(
            new BasicAWSCredentials(n.KlicId, n.Klic),
            new AmazonS3Config
            {
                ServiceURL = n.Endpoint,
                ForcePathStyle = true,
                AuthenticationRegion = "auto",
            });

    public async Task UlozAsync(
        string klic, byte[] data, string typ, CancellationToken ct, string? cache = null)
    {
        using var obsah = new MemoryStream(data);
        var pozadavek = new PutObjectRequest
        {
            BucketName = nastaveni.Bucket,
            Key = klic,
            InputStream = obsah,
            ContentType = typ,
            // R2 neumí streamované podepisování, které SDK používá jako
            // výchozí, ani jeho výchozí kontrolní součty (dokumentace
            // Cloudflaru k AWS SDK pro .NET). Obojí se musí vypnout.
            DisablePayloadSigning = true,
            DisableDefaultChecksumValidation = true,
        };

        // Soubor pod jedním klíčem se nikdy nemění — nová fotka je nový klíč.
        // Prohlížeč i Cloudflare ho proto smějí držet napořád. Dokument,
        // který se dá stáhnout z vývěsky, si řekne o svou hlavičku sám:
        // s roční cache by Cloudflare vydával kopii ještě rok po smazání.
        pozadavek.Headers.CacheControl = cache ?? "public, max-age=31536000, immutable";

        await s3.PutObjectAsync(pozadavek, ct);
    }

    /// <summary>
    /// Chybějící soubor vrací <c>null</c>, ne výjimku: záznam v databázi
    /// a soubor v cizí službě se nedají držet v jedné transakci, takže
    /// „záznam je a soubor ne" je stav, který nastat může.
    /// </summary>
    public async Task<Stream?> CtiAsync(string klic, CancellationToken ct)
    {
        try
        {
            var odpoved = await s3.GetObjectAsync(nastaveni.Bucket, klic, ct);
            return odpoved.ResponseStream;
        }
        catch (AmazonS3Exception e) when (e.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task SmazAsync(string klic, CancellationToken ct) =>
        await s3.DeleteObjectAsync(nastaveni.Bucket, klic, ct);

    /// <summary>
    /// Podpis se počítá na místě z klíčů, bez cesty do úložiště. SDK 4.x
    /// podepisuje vždycky SigV4, které R2 vyžaduje.
    /// </summary>
    public string? AdresaKeCteni(string klic, TimeSpan platnost) =>
        s3.GetPreSignedURL(new GetPreSignedUrlRequest
        {
            BucketName = nastaveni.Bucket,
            Key = klic,
            Verb = HttpVerb.GET,
            Expires = DateTime.UtcNow.Add(platnost),
        });

    public string? AdresaKZapisu(string klic, string typ, TimeSpan platnost) =>
        s3.GetPreSignedURL(new GetPreSignedUrlRequest
        {
            BucketName = nastaveni.Bucket,
            Key = klic,
            Verb = HttpVerb.PUT,
            ContentType = typ,
            Expires = DateTime.UtcNow.Add(platnost),
        });

    public async Task<long?> VelikostAsync(string klic, CancellationToken ct)
    {
        try
        {
            var meta = await s3.GetObjectMetadataAsync(nastaveni.Bucket, klic, ct);
            return meta.ContentLength;
        }
        catch (AmazonS3Exception e) when (e.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return null;
        }
    }
}

/// <summary>
/// Úložiště, které není nastavené. Čtení běží dál — obrázky, které už
/// existují, mají adresu — jen nahrávání se nenabízí.
/// </summary>
public sealed class NenastaveneUloziste(FotkyNastaveni nastaveni) : IUloziste
{
    public bool Pripraveno => false;

    public string? VerejnaAdresa =>
        string.IsNullOrWhiteSpace(nastaveni.VerejnaAdresa) ? null : nastaveni.VerejnaAdresa;

    public Task UlozAsync(
        string klic, byte[] data, string typ, CancellationToken ct, string? cache = null) =>
        throw new InvalidOperationException("Úložiště fotek není nastavené.");

    /// <summary>
    /// Bez nastaveného úložiště tam soubor není. <b>Nepadá</b>, na rozdíl od
    /// zápisu: čtení se ptá, jestli soubor je, a odpověď „není" je platná.
    /// </summary>
    public Task<Stream?> CtiAsync(string klic, CancellationToken ct) =>
        Task.FromResult<Stream?>(null);

    public Task SmazAsync(string klic, CancellationToken ct) =>
        throw new InvalidOperationException("Úložiště fotek není nastavené.");
}

public static class UlozisteRegistrace
{
    /// <summary>
    /// Zaregistruje úložiště. <b>Neúplné nastavení nespadne</b>, jen
    /// nahrávání vypne — web bez fotek je pořád web, zatímco aplikace, která
    /// nenaběhne kvůli chybějícímu klíči k fotkám, neukáže ani výsledky.
    /// </summary>
    public static bool PridejUloziste(this IServiceCollection services, IConfiguration konfigurace)
    {
        var nastaveni = konfigurace.GetSection("Fotky").Get<FotkyNastaveni>() ?? new FotkyNastaveni();
        // Soubor s tajemstvím často končí novým řádkem z editoru nebo `echo`.
        // V klíči by znamenal odmítnutý podpis bez jakéhokoliv vodítka.
        nastaveni.KlicId = nastaveni.KlicId?.Trim();
        nastaveni.Klic = nastaveni.Klic?.Trim();
        services.AddSingleton(nastaveni);

        if (!nastaveni.Uplne)
        {
            services.AddSingleton<IUloziste, NenastaveneUloziste>();
            return false;
        }

        services.AddSingleton(S3Uloziste.Klient(nastaveni));
        services.AddSingleton<IUloziste, S3Uloziste>();
        return true;
    }
}
