import type { Metadata } from "next";
import Link from "next/link";
import { prihlasovaniJde } from "@/lib/oidc";
import { nactiSerie, nactiSerii } from "@/lib/api";
import { vyzvaKPrihlasce } from "@/lib/registrace-lodi";
import { dnesVPraze } from "@/lib/terminy";
import { maSezeni, nactiJa } from "@/lib/ja";
import { mojeLodeVNabidce, mujPoharProVyzvu } from "@/lib/muj-pohar-sezeni";
import { uzVPoharu } from "@/lib/uz-v-poharu";
import { prava } from "@/lib/co-smim";
import { jmenoRocniku, minuleRocniky } from "@/lib/prepnuti-rocniku";
import { nactiZobrazeny } from "@/lib/zobrazeny-rocnik";
import { PruhVyjimky } from "@/app/pruh-vyjimky";
import { OdkazJinam } from "@/app/odkaz-jinam";
import { Menu } from "@/app/menu";
import { Logo, ZnakPozadi } from "@/app/logo";
import { PruhUkazky } from "@/app/ukazka";
import { UKAZKOVE_SERIE } from "@/lib/ukazka";
import { PrepinacRezimu } from "@/app/rezim";
import { cookies } from "next/headers";
import { COOKIE_REZIM, jeRezim } from "@/lib/rezim";
import { Profil } from "@/app/profil";
import { Partneri } from "@/app/partneri";
import { OdkazUcet } from "@/app/odkaz-ucet";
import { OBRAZEK_NAHLEDU } from "@/lib/nahled";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Orlický pohár", template: "%s — Orlický pohár" },
  description: "Seriál závodů plachetnic na Orlické přehradě.",
  // Absolutní adresy pro náhled odkazu (`og:image`). Bez WEB_URL (vývoj)
  // je Next složí z localhostu, a to nevadí.
  metadataBase: process.env.WEB_URL ? new URL(process.env.WEB_URL) : undefined,
  openGraph: {
    siteName: "Orlický pohár",
    locale: "cs_CZ",
    type: "website",
    images: OBRAZEK_NAHLEDU,
  },
  // Bez tohohle odkazu čtečka kanál nenajde jinak než tím, že ho někdo
  // pošle adresou. Vydává jen náš vlastní obsah, viz app/rss.xml/route.ts.
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: "Orlický pohár" }] } },
};

/**
 * <b>Nic se nesmí předrenderovat při buildu.</b> Hlavička nese přihlášeného
 * a je v layoutu, takže ji dědí každá stránka — a předrenderovaná hlavička
 * lže dvakrát: jednou o tom, kdo je přihlášený, a jednou o tom, že
 * přihlašování vůbec existuje. `prihlasovaniJde` se totiž vyhodnotí z
 * proměnných prostředí, a ty při buildu nejsou; nastavují se až za běhu.
 *
 * Projevilo se to jako „po přihlášení chvíli trvá, než naskočí profil":
 * `/pravidla` a `/appka` se stavěly staticky a vracely se z cache s
 * `s-maxage=31536000`, tedy s hlavičkou bez profilu i bez odkazu na
 * přihlášení. Na dynamických stránkách se profil objevil hned.
 *
 * Konfigurace v layoutu platí i pro všechny stránky pod ním, takže tohle
 * je jediné místo, kde to musí stát.
 */
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  // Hlavička se ptá, kdo je přihlášený. Dokud identita neběží, je to null
  // a nic navíc se nezobrazí — veřejné stránky se tím nemění.
  const { ja, duvod } = await nactiJa();
  // Cookie bez platného tokenu je vlastní stav, ne „nepřihlášený". Kdyby se
  // slil s ním, nabízel by web přihlášení někomu, kdo se nemůže odhlásit.
  const sezeni = ja ? true : await maSezeni();
  // Kdo pracuje, nepotřebuje výkladní skříň — viz pás partnerů níž.
  // Editor v tom není schválně: Filip jmenoval „rozhodčí, pořadatel a výše".
  const maRoliVeSprave = prava(ja).some((u) =>
    u.role === "Organizator" || u.role === "Rozhodci" || u.role === "Spravce",
  );
  // Aktuální ročník pro výzvy k přihlášce, zobrazený pro odkazy v hlavičce:
  // liší se, jen když si přihlášený přepnul historii nebo trénink (NA11).
  // Výpadek API hlavičku shodit nesmí, odkazy se jen vynechají.
  const serie = await nactiSerie().catch(() => undefined);
  const rocnik = serie?.[0];
  const zobrazeny = await nactiZobrazeny();
  // Přijímá nejnovější rok přihlášky lodí? Jen pro první položku menu;
  // detail má minutovou cache, výpadek položku jen schová.
  const detail = rocnik ? await nactiSerii(rocnik.slug).catch(() => null) : null;
  // Před vypsáním první regaty se přihlásit nedá; kalendář má menu pod
  // položkou Ročník, druhý odkaz na totéž by tu jen překážel.
  const vyzva = detail ? vyzvaKPrihlasce(detail.zavody, dnesVPraze()) : "skoncil";
  const prihlasky = vyzva !== "skoncil" && vyzva !== "pred-vypsanim";
  // Kapitán se všemi loděmi v ročníku výzvy k přihlášce nevidí (lib/uz-v-poharu.ts).
  const vPoharu = Boolean(rocnik && ja && uzVPoharu(await mujPoharProVyzvu(), rocnik.rok));
  // Moje lodě v nabídce účtu jen tomu, kdo vede dvě a víc lodí (NA8-1).
  const mojeLode = ja ? await mojeLodeVNabidce(detail, dnesVPraze()) : null;
  // Ručně zvolený vzhled. Bez cookie `undefined` a web se řídí systémem.
  const ulozeny = (await cookies()).get(COOKIE_REZIM)?.value;
  const rezim = jeRezim(ulozeny) ? ulozeny : undefined;

  return (
    <html lang="cs" data-rezim={rezim}>
      <body>
        {/* Cíl skoku pro tlačítko „nahoru". Kotva místo javascriptu:
            stránky se renderují serverem a kvůli jednomu tlačítku nemá smysl
            tahat na klienta hydrataci. */}
        <span id="nahoru" />
        <ZnakPozadi />
        {/* Jediné upozornění na vymyšlená data, nad menu (Filip, 15. 9. 2026).
            Od 9. 10. 2026 jen nad ročníkem, který ukázkový doopravdy je —
            rozhoduje `patriPruh`. */}
        <PruhUkazky ukazkove={UKAZKOVE_SERIE} naUvodu={zobrazeny?.rocnik.slug} />
        {rocnik && zobrazeny && (
          <PruhVyjimky
            aktualni={{ slug: rocnik.slug, rok: rocnik.rok }}
            zobrazeny={{ slug: zobrazeny.rocnik.slug, rok: zobrazeny.rocnik.rok, druh: zobrazeny.druh }}
            minule={minuleRocniky(serie ?? []).map(({ slug, rok }) => ({ slug, rok }))}
          />
        )}
        <header className="hlavicka">
          <div className="obal">
            {/* Logo Orlik Yacht Series od rozhodčího (22. 9. 2026). Appka má
                zatím původní značku z app/scripts/ikona.py, ta je v
                app/logo-puvodni.tsx. */}
            <Link className="znacka" href="/" aria-label="Orlický pohár — úvodní stránka">
              <Logo />
            </Link>
            {/* Podtitulek tu byl nadbytečný — totéž stojí hned pod fotkou. */}
            <nav>
              {/* <b>Domů se přestěhovalo do nabídky</b> (Filip, postřeh 2:
                  *„horní menu se zkrátí na Ročník a Domů se nakonec
                  schová"*). Cestu domů nese značka vlevo, na kterou se
                  kliká odjakživa; vypsaný odkaz vedle ní byl druhá cesta
                  k témuž.

                  <b>Zbyl Ročník</b>, jak postřeh 2 chtěl. Průběžné pořadí
                  z hlavičky odešlo, protože je <b>tabem okna ročníku</b>
                  (`pruh-serie.tsx`, `klic: "poradi"`) — a dva odkazy na
                  totéž o patro od sebe se čtou jako dvě různá místa.

                  Nejčastější cesta se tím neprodlužuje: tab je vidět hned
                  po otevření ročníku. Z nabídky pořadí odešlo taky
                  (Filip, 7. 12. 2026). */}
              {zobrazeny && (
                <OdkazJinam className="jen-siroke" href={`/serie/${zobrazeny.rocnik.slug}`}>
                  {jmenoRocniku(zobrazeny)}
                </OdkazJinam>
              )}
              <PrepinacRezimu />
              <Menu
                rocnik={rocnik}
                zobrazeny={zobrazeny && { slug: zobrazeny.rocnik.slug, jmeno: jmenoRocniku(zobrazeny) }}
                prihlasky={prihlasky}
                vPoharu={vPoharu}
                rucniRezim={Boolean(rezim)}
              />
              {/* Přihlášení se nabízí, jen když je nastavené. Odkaz na
                  neexistující tok by byl slib, který web nesplní. */}
              {prihlasovaniJde &&
                (sezeni ? (
                  <Profil
                    ja={ja}
                    duvod={duvod}
                    mojeLode={mojeLode}
                    verejne={serie ?? []}
                    zobrazeny={zobrazeny?.rocnik.slug}
                  />
                ) : (
                  <OdkazUcet />
                ))}
            </nav>
          </div>
        </header>
        <main className="obal">{children}</main>
        {/* <b>Pořadatel, rozhodčí a správce pás partnerů nevidí nikde</b>
            (Filip za Miloše, 27. 10. 2026; rozhodnuto konziliem 12. 11.).
            Ve správě ho vypínala kotva v `sprava/layout.tsx`, jenže Miloš
            řekl „nikde" — a na veřejnou stránku regaty se dívá právě
            proto, aby viděl, co vidí závodník.

            Pás je `position: fixed` a drží `--paticka`, tedy 4,75 rem;
            na telefonu na výšku je to přes desetinu obrazovky, trvale,
            a rozhodčí u vody pracuje právě na telefonu.

            <b>Váže se to na roli, ne na adresu</b>, a na cachování to vliv
            nemá: mikrocache pouští požadavek s cookie sezení mimo cache
            (`deploy/cache/default.conf`), takže se stránka bez pásu
            nemůže vydat nepřihlášenému. Veřejnost, závodníci i tabule ho
            vidí dál, takže slib partnerům platí. */}
        {maRoliVeSprave ? <span className="bez-partneru" hidden /> : <Partneri />}
        {/* Výsledková tabulka bývá dlouhá a hlavička sice drží nahoře, ale
            na začátek stránky se z jejího konce jinak nedostaneš. */}
        <a className="nahoru" href="#nahoru" aria-label="Zpátky nahoru">
          <span aria-hidden="true">↑</span>
        </a>
      </body>
    </html>
  );
}
