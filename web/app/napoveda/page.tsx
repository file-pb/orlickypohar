import Link from "next/link";
import { Boky } from "@/app/boky";
import { JEN_TUHLE_REGATU } from "@/lib/slovnik-kapitana";

export const metadata = {
  title: "Nápověda",
  description:
    "Jak přihlásit loď, jak se dostat ke své lodi a jak se vypisuje regata, zapisují výsledky a pouští ven — podle toho, kdo co smí.",
};

/**
 * Nápověda: jak co založit.
 *
 * <b>Zadání od Filipa (8. 10. 2026):</b> *„budeme tam muset udělat help
 * s návody jak co založit a ty informační věty (např. o založení lodi)
 * udělat s proklikem, ať je to user friendly."*
 *
 * <b>Píše se podle kódu, ne podle představy.</b> Kdo co smí, je opsané
 * z `Kalendar.KdoSmi`, `Workflow.KdoSmi` a `Prava.Smi`; kde se tvrzení
 * rozešlo s kódem, platí kód a věta na obrazovce se opravila (tak padla
 * věta „první, kdo se k lodi připojí, je kapitán" — kód dělá posádku
 * vždycky).
 *
 * <b>Sem vedou prokliky z informačních vět.</b> Každý oddíl má proto
 * `id`, které se nesmí měnit bez projití odkazů — jsou roztroušené po
 * celé správě i po veřejném webu.
 *
 * <b>Co aplikace neumí, je tu taky</b>, a schválně. Nejdražší je hledání
 * funkce, která není; krátký seznam na konci ušetří víc času než
 * kterýkoliv návod výš.
 *
 * <b>Nápověda se měří, ne odhaduje</b> (Filip, 26. 10. 2026: *„mohli
 * bychom udělat nápovědu tak, aby byla strukturovaná?"*). Struktura tu byla
 * — rozcestník, oddíly, stabilní `id` — jenže **text končil 8. října**.
 * Změřeno: slova *klíč*, *tracking*, *polohy*, *sledování*, *okno*,
 * *rozprava*, *upozornění*, *tabule*, *prvek trati* a *úvodník* se v celém
 * souboru nevyskytovala ani jednou, *trať* dvakrát a *appka* jednou. Šest
 * oddílů proto přibylo (trať, sledování, klíče, tabule, upozornění, appka)
 * a mají pevný tvar: co to je → kdo smí → v jakém pořadí → když to nejde.
 *
 * <b>Opsané odkud:</b> stavy trati z `StavTrati` a `TypPrvku`, pořadí
 * závodního dne z `OknaEndpoints` a `NastaveniSprava`, kdo smí na klíče
 * z `KliceSprava.SmiVydavatAsync` a `SmiSpravovatAsync` a z cesty regaty
 * v `KliceEndpoints`, co vidí posádky z `CoVidiPosadky`, podmínka vysílání
 * ven ze `SpoctiVenAsync`, podoby tabule z `Rezim` v
 * `serie/[slug]/zavody/[zavod]/tabule/obrazovka.tsx`. Kde se tvrzení
 * rozešlo s kódem, platí kód.
 *
 * <b>Oddíl o tabuli zastaral za jediný den</b> (26. 10. 2026). Stálo
 * v něm, že tabule bez vysílání jezdí „ukázkovou rozjížďku" — jenže ty
 * ukázkové plavby z ostré tabule téhož dne zmizely a je na jejich místě
 * startovní listina. Text se mezitím dostal i do tištěného návodu pro
 * rozhodčího, takže nepravda v nápovědě neplatí jen tady: <b>opisuje se
 * z ní dál</b>. Proto je tu teď i to, co se přepíná samo, a demo pod
 * třemi tečkami.
 */
export default function Napoveda() {
  return (
    <Boky>
      <h1>Nápověda</h1>
      <p className="podtitulek">
        Když něco nejde, bývá to stavem regaty nebo rolí.
      </p>

      <nav aria-label="Obsah nápovědy">
        <ul className="seznam">
          <li>
            <b>Pro závodníky:</b> <a href="#prihlasit-lod">přihlásit loď</a> ·{" "}
            <a href="#moje-lod">dostat se ke své lodi</a> ·{" "}
            <a href="#posadka">přidat posádku</a>
          </li>
          <li>
            <b>Pro pořadatele:</b> <a href="#kde-to-je">kde se co najde</a> ·{" "}
            <a href="#po-sobe">v jakém pořadí</a> ·{" "}
            <a href="#vypsat-regatu">vypsat regatu</a> ·{" "}
            <a href="#prihlasky">přihlášky</a> · <a href="#smernice">směrnice</a> ·{" "}
            <a href="#boje">bóje</a> · <a href="#vysledky">výsledky</a> ·{" "}
            <a href="#role">kdo co smí</a>
          </li>
          <li>
            <b>Na vodě a v telefonu:</b> <a href="#trat">trať z bójí</a> ·{" "}
            <a href="#tracking">sledování lodí</a> · <a href="#klice">telefon na loď</a> ·{" "}
            <a href="#tabule">tabule</a> · <a href="#upozorneni">upozornění</a> ·{" "}
            <a href="#appka">co umí appka</a>
          </li>
          <li>
            <b>Když něco nejde:</b> <a href="#proc-neni-venku">proč to není venku</a> ·{" "}
            <a href="#co-neumime">co aplikace neumí</a>
          </li>
        </ul>
      </nav>

      <h2 id="prihlasit-lod">Jak přihlásit loď na regatu</h2>
      <p>
        <b>Z účtu kapitána.</b> Loď se nejdřív jednou za rok{" "}
        <b>přihlásí do poháru</b> (<Link href="/prihlaska">přihláška do poháru</Link>, odkaz je
        i u kalendáře) a rozhodčí přihlášku posoudí. Loď, která už v poháru jela, se nezakládá
        znovu — v přihlášce se napíše její jméno, požádá se o převzetí a rozhodčí ji předá na
        tvůj účet. Platí to i pro loď koupenou od kapitána, který účet má: předává ji jen rozhodčí
        a dosavadní majitel i jeho kapitáni k ní ztratí přístup. Jak na tom
        přihláška je, stojí v kalendáři ročníku pod každou regatou.
      </p>
      <p>
        Na každou regatu pak stačí na její stránce klepnout <b>Přihlásit loď</b>, vybrat
        svou loď a potvrdit souhlas s pravidly. Přihlásit loď na regatu jde <b>až od chvíle, kdy je
        regata vypsaná</b>. Přihláška <b>není hned ve startovní listině</b>: pořadatel ji
        zapíše jedním klepnutím a teprve pak je loď vidět veřejně.
      </p>
      <p className="poznamka">
        <b>{JEN_TUHLE_REGATU}</b> Domluv se s pořadatelem, ten loď
        zapíše sám. Veřejný formulář bez účtu od prosince 2026 není.
      </p>

      <h2 id="moje-lod">Jak se dostat ke své lodi</h2>
      <p>Vedou tam tři cesty a liší se tím, kdo je otevírá:</p>
      <ol className="seznam">
        <li>
          <b>E-mail z přihlášky.</b> Jde sama: když e-mail na přihlášce vede
          právě k jedné osobě, spáruje se účet s lodí při přihlášení.
        </li>
        <li>
          <b>Kód do posádky.</b> Šest znaků s platností čtvrt hodiny, také jako
          QR. Ukáže ho kapitán nebo majitel{" "}
          <Link href="/moje-lode">u své lodi</Link>. Zadává se v{" "}
          <Link href="/pripojeni">Přidat se do posádky</Link>. Je jen pro stálou
          posádku: kdo jede jednu regatu na cizí lodi, kód nezadává a řekne si
          kapitánovi té lodi o <a href="#klice">QR pro telefon</a>.
        </li>
        <li>
          <b>Žádost o místo v posádce.</b> Kdo kód do posádky nemá, požádá o místo
          v posádce a <b>kapitán žádost přijme</b>. Zamítnutí je natrvalo — znovu
          o tutéž loď požádat nejde.
        </li>
      </ol>
      <p className="poznamka">
        Všechny tři dělají <b>stálou posádku</b>. <b>Kapitána lodi v poháru určuje
        správce poháru</b>, protože vazba platí celý rok a napříč regatami; pověření
        k jedné regatě na ni nedosáhne.
      </p>

      <h2 id="posadka">Jak přidat posádku</h2>
      <p>
        Kapitán nebo majitel klepne <Link href="/moje-lode">u své lodi</Link>{" "}
        na <i>Přidat do posádky (QR)</i> a ukáže ho posádce — na displeji nebo jako QR.
        Kód do posádky platí čtvrt hodiny a <b>může ho použít víc lidí</b>, takže se
        jím přidá celá stálá posádka naráz.
      </p>
      <p>
        Kdo s lodí jede jen jednu regatu, nebo jen veze telefon, kód do posádky
        nepotřebuje. Stačí mu <a href="#klice">QR pro telefon</a>.
      </p>
      <p className="poznamka">
        Role posádky se z webu nemění. Kdo má být kapitán, řekne{" "}
        <a href="#role">správci poháru</a>.
      </p>

      <h2 id="kde-to-je">Kde se co ve správě najde</h2>
      <p>
        Ikonka účtu vpravo nahoře → <i>Ročník</i>. Otevře se letošní ročník v tabu{" "}
        <i>Kalendář</i>. Co čeká na tebe, ukáže <b>červené číslo</b> na tabu a u regaty,
        v okně regaty pak štítek <i>na tahu jsi ty</i> u kroku dne. Do správy regaty
        vede odkaz i z její veřejné stránky.
      </p>
      <p>
        V téže nabídce má správce celého webu <i>Web</i> (obecné články, oprávnění,
        flotila) a <i>Ladění</i> (testovací pohár, co web stojí, pošta).
      </p>
      <p>
        Pracuje se s letošním ročníkem. Minulý se otevře v <Link href="/historie">Archivu</Link>,
        testovací pohár v <i>Ladění</i>. Nahoře pak stojí modrý nebo žlutý pruh a web i správa
        ukazují ten ročník, dokud v pruhu neklepneš na <i>Zpět</i> nebo nezavřeš prohlížeč.
        Vidíš to jen ty.
      </p>

      <h2 id="po-sobe">V jakém pořadí to jde</h2>
      <p>„Nejde to" bývá „ještě na to nedošla řada":</p>
      <ol className="seznam">
        <li>ročník je nahraný (<a href="#co-neumime">import</a>) a role rozdané;</li>
        <li>regata má potvrzený termín (tab Regaty);</li>
        <li>regata je vypsaná — tím se otevřou přihlášky;</li>
        <li>lodě přihlášené, směrnice vyvěšená, trať postavená;</li>
        <li>rozjížďky zapsané, rozhodčí regatu uzná.</li>
      </ol>

      <h2 id="vypsat-regatu">Jak vypsat regatu</h2>
      <dl className="udaje">
        <div>
          <dt>Plánovaná → Potvrzená</dt>
          <dd>
            <span>rozhodčí:</span> termín platí
          </dd>
        </div>
        <div>
          <dt>Potvrzená → <b>Vypsaná</b></dt>
          <dd>
            <span>pořadatel regaty:</span> přihlášky, prezence
          </dd>
        </div>
        <div>
          <dt>Vypsaná → Odjetá</dt>
          <dd>
            <span>pořadatel regaty:</span> výsledky jdou do poháru
          </dd>
        </div>
        <div>
          <dt>Zveřejnit</dt>
          <dd>
            <span>správce ročníku:</span> regata je na webu
          </dd>
        </div>
      </dl>
      <p className="poznamka">
        Termín se potvrzuje na řádku regaty v tabu <i>Kalendář</i>, závod se vypisuje
        v dlaždici <i>Vypsání závodu</i>. Krok zpět, zrušení a skrytí najdeš v regatě
        dole v oddílu <i>Stav regaty</i>. Zrušit smí pořadatel regaty, rozhodčí
        i správce; odjetou regatu zrušit nejde.
      </p>

      <h2 id="prihlasky">Přihlášky lodí</h2>
      <p>
        Vede je <b>pořadatel regaty</b>: zapisuje, potvrzuje prezenci, značí
        nedostavení. <b>Vyloučit loď smí jen rozhodčí.</b>
      </p>

      <h2 id="smernice">Plachetní směrnice</h2>
      <p>
        PDF vyvěšuje <b>pořadatel nebo rozhodčí</b>. Oprava je nová verze, platí ta
        nejnovější. Verzi, která venku být nemá, stáhneš z vývěsky (s důvodem).
      </p>

      <h2 id="boje">Bóje na trati</h2>
      <p>
        <b>Pořadatel nebo rozhodčí</b> u bóje klepne v appce <i>Pípnout</i> a telefon
        pošle polohu (horší než 100 m nevezme). Bez telefonu u bóje jde polohu zadat
        z mapy, odkazem nebo QR. Přenastavení i sebrání zůstává v historii.
      </p>

      <h2 id="trat">Trať: z bójí se skládají prvky</h2>
      <p>
        <b>Bóje je věc ve vodě, prvek je úkol pro loď</b> (otočná, brána, start, cíl).
        Pořadí prvků je trať.
      </p>
      <div className="tabulka-obal">
        <table>
          <thead>
            <tr>
              <th>Stav</th>
              <th>Kdo</th>
              <th>Co znamená</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Rozestaveno</td>
              <td>pořadatel</td>
              <td>staví se</td>
            </tr>
            <tr>
              <td>Hotovo</td>
              <td>pořadatel</td>
              <td>čeká na rozhodčího</td>
            </tr>
            <tr>
              <td>Přijato</td>
              <td><b>rozhodčí</b></td>
              <td>platí a je venku</td>
            </tr>
            <tr>
              <td>Přestavba</td>
              <td>rozhodčí</td>
              <td>venku stojí „počkej"</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="tracking">Sledování lodí na vodě</h2>
      <p>
        Ve správě regaty jde den krok za krokem v <i>Regatě</i>, pro{" "}
        <b>pořadatele nebo rozhodčího</b>. Postup:
      </p>
      <ol className="seznam">
        <li>v kartě rozpravy nastavit, co je vidět venku a co uvidí posádky (nic / jen sebe / i ostatní);</li>
        <li><b>otevřít den</b> na rozpravě — teprve pak server bere trasy; omyl jde do 15 minut vrátit;</li>
        <li>odstartovat rozjížďku v appce — polohy jdou ven jen během ní;</li>
        <li>po návratu záznam poloh skončí sám; pořadatel ho na <i>Lodích živě</i> smí ukončit dřív.</li>
      </ol>
      <p className="poznamka">
        Po rozpravě smí nastavení měnit jen rozhodčí, jen přísněji a s důvodem. Mapa
        umí <i>živě</i> i <i>záznam</i> rozjížďky s posuvníkem času.
      </p>

      <h2 id="klice">Telefon na loď</h2>
      <p>
        Aby telefon vysílal polohu za loď, musí od ní mít <b>klíč</b>. Je to
        oprávnění, ne přihlášení: kdo klíč má, smí za tu loď vysílat polohu.
        Telefon ho dostane z <b>QR pro telefon</b>, který mu ukáže kdokoli z lodi
        (tlačítko <i>Telefony na loď</i> v kalendáři u schválené přihlášky,{" "}
        <Link href="/moje-lode">u své lodi</Link> nebo v appce). QR platí 48 hodin a jen pro jeden telefon. Za to, kdo ten
        člověk je, ručí ten, kdo mu QR ukázal — stejně jako když někdo půjčí klíč
        od loděnice. <b>O posádce se nic nevede</b>, nanejvýš jméno, aby se
        vědělo, kdo je kdo.
      </p>
      {/* Seznam místo tabulky: tabulka měla na telefonu 711 px a posouvala
          se do strany (revize webu, 9. 12. 2026; konzilium posadky-ergonomie). */}
      <dl className="udaje">
        <div>
          <dt>Ukázat QR pro telefon</dt>
          <dd>majitel, kapitán, <b>i posádka</b> — ale jen ta s účtem</dd>
        </div>
        <div>
          <dt>Vidět telefony na lodi</dt>
          <dd>majitel, kapitán; u své regaty i pořadatel a rozhodčí</dd>
        </div>
        <div>
          <dt>Vypnout vysílání polohy cizímu telefonu</dt>
          <dd>majitel, kapitán; u své regaty i pořadatel a rozhodčí</dd>
        </div>
        <div>
          <dt>Vypnout a zapnout vysílání polohy <b>svému</b> telefonu</dt>
          <dd>ten, kdo telefon veze, i bez účtu</dd>
        </div>
        <div>
          <dt>Odebrat telefon</dt>
          <dd>majitel, kapitán; u své regaty i pořadatel a rozhodčí</dd>
        </div>
      </dl>
      <p className="poznamka">
        <b>Ukázat QR smí víc lidí, než kolik jich smí telefon odebrat</b>, protože
        odebrání je zásah do cizího telefonu a za posádku odpovídá kapitán.{" "}
        <b>Pořadatel na telefony dosáhne u své regaty</b> kvůli pasti „telefon
        zůstal v autě" — tu vidí z vody právě on a kapitán o ní neví. Sáhne jen na
        telefony lodí, které tu regatu jedou.
      </p>
      <p className="poznamka">
        <b>Vypnout vysílání polohy není totéž co smazat klíč v appce.</b> Smazání
        maže klíč jen v telefonu a nikdo jiný se to nedozví; vypnutí je stav na
        serveru, který uvidí i kapitán. Kdo odjíždí po prvním dni domů, vysílání
        polohy vypne — a druhý den ho zase zapne. <b>Odebrat telefon je nevratné</b>{" "}
        a telefonu zavře cestu i k vlastní rozdělané trase, takže co nestihl
        poslat, už nepošle.
      </p>

      <h2 id="vysledky">Výsledky: od zápisu po web</h2>
      <p>
        Pořadatel založí rozjížďku a zapíše dojezdy — v cíli klepáním, nebo z papíru.
      </p>
      <div className="tabulka-obal">
        <table>
          <thead>
            <tr>
              <th>Stav</th>
              <th>Kdo</th>
              <th>Co znamená</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Navrženo</td>
              <td>pořadatel</td>
              <td>dá se opravovat</td>
            </tr>
            <tr>
              <td>Schváleno</td>
              <td>rozhodčí</td>
              <td>zamčeno</td>
            </tr>
            <tr>
              <td>K revizi</td>
              <td>rozhodčí</td>
              <td>vráceno k opravě</td>
            </tr>
            <tr>
              <td>Potvrzeno</td>
              <td>správce ročníku</td>
              <td>uzavřeno</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="poznamka">
        Zapisovali dva? Druhé uložení nabídne porovnání, nic se nepřepíše samo.
      </p>

      <h2 id="tabule">Tabule na telku</h2>
      <p>
        Na televizi stačí otevřít{" "}
        <Link href="/tabule">orlickypohar.klihovka.cz/tabule</Link> — ukáže regatu,
        která se jede, jinak nejbližší příští. Bez přihlášení. Sama přepíná: před
        startem listina a čas, při jízdě mapa s loděmi, mezi rozjížďkami pořadí
        a záznam, po regatě výsledky.
      </p>
      <p className="poznamka">
        Mapa s loděmi potřebuje přijatou trať, zapnuté vysílání, otevřený den a jedoucí
        rozjížďku. Ukázka mimo závod je pod třemi tečkami vpravo dole.
      </p>

      <h2 id="upozorneni">Upozornění do telefonu</h2>
      <p>
        V appce na obrazovce ročníku, bez účtu. Zpráva přijde, když rozhodčí uzná
        výsledky regaty. Upozornění na odložený start zatím nejsou.
      </p>

      <h2 id="appka">Co umí appka</h2>
      <p>
        Nahrát trasu lodi, spárovat telefon s lodí klíčem, odebírat upozornění.
        Bez signálu body počká a pošle je později.
      </p>

      <h2 id="role">Kdo co smí</h2>
      <p>
        Role platí na celý ročník, nebo na jednu regatu. Dostat ji může jen ten, kdo
        se už aspoň jednou přihlásil.
      </p>
      <dl className="udaje">
        <div>
          <dt>Pořadatel regaty</dt>
          <dd>vypsat a odjet regatu, přihlášky, směrnice, trať, zápis výsledků</dd>
        </div>
        <div>
          <dt>Rozhodčí</dt>
          <dd>termíny, uznat výsledky, protesty, vyloučit loď, role pro regatu</dd>
        </div>
        <div>
          <dt>Editor</dt>
          <dd>novinky</dd>
        </div>
        <div>
          <dt>Správce ročníku</dt>
          <dd>všechno, k tomu kapitáni lodí, zveřejnění a potvrzení výsledků</dd>
        </div>
      </dl>

      <h2 id="proc-neni-venku">Proč regata není venku nebo v pořadí poháru</h2>
      <ol className="seznam">
        <li>ročník není puštěný ven (správce);</li>
        <li>regata není zveřejněná (správce);</li>
        <li>regata není odjetá — do pořadí jdou jen odjeté;</li>
        <li>výsledky nejsou puštěné ven;</li>
        <li>je to komunitní akce, ne kolo poháru.</li>
      </ol>

      <h2 id="co-neumime">Co aplikace neumí</h2>
      <ul className="seznam">
        <li>založit ročník a jeho prvního správce — jen importem;</li>
        <li>zapsat posádku nebo kormidelníka ve správě — zapisuje je kapitán v přihlášce;</li>
        <li>změnit majitele lodi ručně — přes převzetí lodi, schvaluje rozhodčí;</li>
        <li>dát roli účtu, který ještě neexistuje;</li>
        <li>smazat vyvěšenou směrnici nebo bóji — směrnice se stahuje, bóje sbírá.</li>
      </ul>

      <p className="poznamka">Něco chybí nebo nesedí? Napiš pořadateli.</p>
    </Boky>
  );
}
