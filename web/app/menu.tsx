import { ZavriMimo } from "@/app/zavri-mimo";
import { Domu } from "@/app/domu";
import { OdkazJinam } from "@/app/odkaz-jinam";
import { prihlasitLodDoPoharu } from "@/lib/slovnik-kapitana";

/**
 * Kebab (⋮) v hlavičce. Na očích zůstává jen značka a profil, zbytek webu
 * je o klepnutí dál — rozdělený podle toho, kdo přišel.
 *
 * Filip, 15. 9. 2026: schovat vždycky, nejen na telefonu. Hlavička je pak
 * na všech šířkách stejná a klidná a nabídka se dá doplňovat, aniž by se
 * řádek menu začal lámat.
 *
 * Postavené stejně jako profil: `<details>` rozbalí prohlížeč sám a
 * `ZavriMimo` jen doplní zavření klepnutím jinam a na Escape.
 */
export function Menu({
  rocnik,
  prihlasky,
  vPoharu,
  rucniRezim,
  minule = [],
}: {
  rocnik?: { slug: string; rok: number };
  /** Nejnovější rok přijímá přihlášky lodí — první položka *Závodím*. */
  prihlasky?: boolean;
  /** Přihlášený má v ročníku všechny lodě — k přihlášce lodi se neláká. */
  vPoharu?: boolean;
  /** Vzhled je přepnutý ručně — nabídne se návrat k systému. */
  rucniRezim?: boolean;
  /** Minulé ročníky, které přihlášený smí spravovat (`lib/pristani-spravy.ts`). */
  minule?: { slug: string; nazev: string; rok: number }[];
}) {
  return (
    <details className="menu">
      <ZavriMimo />
      <summary aria-label="Další stránky" title="Další stránky">
        <span aria-hidden="true">⋮</span>
      </summary>
      <div className="nabidka">
        {/* <b>Rozdělené podle toho, kdo přišel</b> (Filip, postřeh 7
            v `docs/PLAN.md`): *„Veřejnou navigaci strukturovat podle toho,
            kdo přišel — Závodím / Fandím — a vedle toho Legislativa."*
            Legislativa je drobná řada dole, ne třetí skupina.
            Plochý seznam osmi odkazů nutil číst všechny; takhle se čte
            jen ta třetina, která se mě týká.

            <b>Nadpisy, ne vnořená rozbalovátka.</b> Nabídka je sama
            `details` a druhé patro by znamenalo dvě klepnutí k položce,
            která je přitom vidět. Skupiny jsou dvě a vejdou se celé. */}

        <strong className="skupina">Závodím</strong>
        {/* Přihláška lodi první (konzilium vstup návštěvníka, G2): je to
            jediný vstup nového kapitána a z hlavičky jinak nevede. */}
        {rocnik && prihlasky && !vPoharu && (
          <OdkazJinam href="/prihlaska">{prihlasitLodDoPoharu(rocnik.rok)}</OdkazJinam>
        )}
        {/* <b>Moje lodě tu nejsou</b> (Filip, 7. 12. 2026: *„děsná nudle"*).
            Přihlášený je má v profilu (kruh s iniciálami), nepřihlášený
            by na nich našel jen výzvu k přihlášení. Druhá cesta k témuž
            tu brala řádek. */}
        {/* Položka je jen pro stálou posádku, kdo jede jednu regatu na cizí
            lodi, jde přes QR pro telefon (konzilium posadky-ergonomie, 9. 12. 2026). */}
        <OdkazJinam href="/pripojeni">Přidat se do posádky</OdkazJinam>
        {/* Appka je tu, ne u fandění: záznam trasy a upozornění na start
            jsou pro toho, kdo jede. Divákovi stačí web. */}
        <OdkazJinam href="/appka">Appka do telefonu</OdkazJinam>

        <strong className="skupina">Fandím</strong>
        {/* <b>Ročník je tu i v hlavičce, a to schválně.</b> Vypadá to jako
            zdvojení, ale není to týž případ jako průběžné pořadí, které
            z hlavičky odešlo: to má své místo jako tab uvnitř ročníku, tedy
            o patro níž, a dva odkazy do různých pater se čtou jako dvě
            různá místa. Ročník v hlavičce je naproti tomu **zkratka k témuž
            cíli, který nabídka vypisuje celý** — a skupina *Fandím* bez
            něj by byla nekompletní.

            Na úzkém displeji se odkaz v hlavičce stejně nevejde (`jen-siroke`),
            takže tam je nabídka jediná cesta.

            <b>Průběžné pořadí tu není</b> (Filip, 7. 12. 2026: *„škrtni i
            průběžné pořadí"*). Je to tab ročníku, takže je o jedno
            klepnutí za odkazem nad ním — a na úvodní stránce má vlastní
            blok. */}
        {rocnik && <OdkazJinam href={`/serie/${rocnik.slug}`}>Ročník {rocnik.rok}</OdkazJinam>}
        {/* <b>Tabule tu nestojí</b> (Filip, 13. 11. 2026: *„tady máme
            zdvojení, volání, tak to nechme jen od té regaty"*). Vedly na ni
            dvě cesty — tahle a odkaz u regaty — a tahle navíc přes
            rozcestník, který si musel dotáhnout ročník i jeho závody, aby
            zjistil, kam vlastně poslat. Tabule patří závodu, takže se na ni
            chodí od závodu.

            Adresa `/tabule` zůstala: na televizi v hospodě se jeden krátký
            řetězec naťuká, kdežto celá cesta se závodem ne. Není to druhá
            cesta v nabídce, je to zkratka pro toho, kdo ji zná z nápovědy. */}
        <OdkazJinam href="/historie">Historie série</OdkazJinam>
        {/* <b>Správa minulých ročníků je jen tady</b> (NA4-5, Filip,
            14. 12. 2026): řeší se vždycky aktuální ročník, historické patří
            hluboko dozadu. Vidí je jen ten, kdo v nich měl roli. Obyčejný
            odkaz ze stejného důvodu jako v `profil.tsx`. */}
        {minule.map((r) => (
          <OdkazJinam key={r.slug} obycejny href={`/sprava/${encodeURIComponent(r.slug)}`}>
            Správa ročníku {r.rok}
          </OdkazJinam>
        ))}

        {/* <b>Legislativa jedním řádkem</b> (Filip, 7. 12. 2026: *„děsná
            nudle"*). Tři stránky, na které se chodí zřídka, nepotřebují
            nadpis ani řádek každá — stačí jim drobná řada pod čarou, jak
            to čtenář zná z patičky. */}
        <div className="legislativa" aria-label="Legislativa">
          <OdkazJinam href="/pravidla">Pravidla</OdkazJinam>
          <OdkazJinam href="/napoveda">Nápověda</OdkazJinam>
          <OdkazJinam href="/osobni-udaje">Osobní údaje</OdkazJinam>
        </div>

        {/* <b>Domů odešlo z hlavičky sem</b> (Filip, postřeh 2: *„horní
            menu se zkrátí na Ročník a Domů se nakonec schová"*). Cesta
            domů nezmizela — nese ji značka vlevo, na kterou se kliká
            odjakživa. Vypsaný odkaz vedle ní byl druhá cesta k témuž
            a bral místo, které v hlavičce není.

            `OdkazJinam` ho na domovské stránce vynechá sám. */}
        <Domu />

        {/* Jen když je vzhled přepnutý ručně: bez toho by se z ruční volby
            nedalo vrátit k systému jinak než smazáním cookie. */}
        {rucniRezim && (
          <form method="post" action="/rezim">
            <input type="hidden" name="na" value="system" />
            <button type="submit">Vzhled podle systému</button>
          </form>
        )}
      </div>
    </details>
  );
}
