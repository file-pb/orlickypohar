import { Boky } from "@/app/boky";
import { KONTAKT_UDAJE } from "@/lib/kontakt";

export const metadata = {
  title: "Osobní údaje",
  description:
    "Co o lidech Orlický pohár sbírá, proč, jak dlouho to drží a kam napsat, když to má zmizet. Včetně polohy lodi, kterou zaznamenává appka.",
};

/**
 * Stránka o zpracování osobních údajů.
 *
 * <b>Vznikla, protože formulář přihlášky sbíral kontakty a neměl kam
 * odkázat</b> (audit 8. 10. 2026). U zaškrtávátka stálo, že se pořadatel
 * může ozvat — a tím to končilo.
 *
 * <b>Popisuje, co kód doopravdy dělá, ne co by se hodilo slíbit.</b> Každé
 * tvrzení o lhůtě nebo o tom, kam se údaje dostanou, má v kódu svoje místo:
 * retenci <c>Kontakty.SmazatStarsiNez</c> a <c>UklidKontaktu</c>, úložiště
 * fotek <c>Fotky__Bucket</c> v compose, účty <c>Identita__Authority</c>.
 * Kdo tu něco změní, musí se podívat tam — jinak stránka začne lhát.
 *
 * Dva správci, protože tak to opravdu je (Filip, 9. 10. 2026): web
 * a databázi provozuje Filip, s přihláškami na svou zastávku pracuje
 * pořadatel.
 *
 * <b>Oddíl o poloze přibyl 10. 11. 2026</b>, protože Google Play u appky
 * s polohou na pozadí žádá zásady na veřejné adrese a prominentní
 * disclosure, který se na ně odvolává — a stránka o poloze dosud neměla ani
 * slovo, přestože appka trasu nahrává na server. Tvrzení o viditelnosti se
 * ověřují v <c>Features/Polohy/PolohyEndpoints.cs</c>, kde má každý ze tří
 * diváků vlastní cestu i vlastní přepínač, prořídnutí v <c>PolohySprava</c>,
 * přenos z telefonu v <c>app/src/lib/tracker/nahravani.ts</c> a to, že trasa
 * patří lodi a ne účtu, v <c>Features/Trasy/Trasa.cs</c>.
 */
export default function OsobniUdaje() {
  return (
    <Boky>
      <h1>Osobní údaje</h1>
      <p className="podtitulek">Co o tobě web ví, proč a jak dlouho.</p>

      <h2>Kdo za to odpovídá</h2>
      <ul>
        <li>
          <b>Filip Burda</b> — provozuje web, databázi i server.
        </li>
        <li>
          <b>Pořadatel regaty</b> — za to, co dělá s přihláškami na svou regatu.
        </li>
      </ul>

      <h2>Co se sbírá a proč</h2>
      <dl className="udaje">
        <div>
          <dt>E-mail a telefon</dt>
          <dd>
            <span>Odkud:</span> přihláška lodi
          </dd>
          <dd>
            <span>Proč:</span> aby se pořadatel mohl ozvat — odložený start, změna programu
          </dd>
        </div>
        <div>
          <dt>Jméno a příjmení kapitána</dt>
          <dd>
            <span>Odkud:</span> přihláška lodi
          </dd>
          <dd>
            <span>Proč:</span> aby bylo jasné, kdo loď přihlásil
          </dd>
        </div>
        <div>
          <dt>Posádka volným textem</dt>
          <dd>
            <span>Odkud:</span> přihláška lodi, nepovinné
          </dd>
          <dd>
            <span>Proč:</span> co tam napíšeš, to tam je — pořadatel to vidí
          </dd>
        </div>
        <div>
          <dt>Číslo člena ČSJ</dt>
          <dd>
            <span>Odkud:</span> přihláška lodi, nepovinné
          </dd>
          <dd>
            <span>Proč:</span> pro Orlický pohár se nevyžaduje
          </dd>
        </div>
        <div>
          <dt>Jméno lodi, kategorie, kormidelník</dt>
          <dd>
            <span>Odkud:</span> startovní listina a výsledky
          </dd>
          <dd>
            <span>Proč:</span> sportovní výsledek — je veřejný
          </dd>
        </div>
        <div>
          <dt>Jméno a e-mail u účtu</dt>
          <dd>
            <span>Odkud:</span> poskytovatel identity při přihlášení
          </dd>
          <dd>
            <span>Proč:</span> aby se vědělo, kdo co smí spravovat
          </dd>
        </div>
        <div>
          <dt>Poloha lodi při závodě</dt>
          <dd>
            <span>Odkud:</span> appka, když posádka spustí záznam
          </dd>
          <dd>
            <span>Proč:</span> trasa pro rozhodčího, podklad k protestu, přenos pro diváka
          </dd>
        </div>
        <div>
          <dt>Fotky</dt>
          <dd>
            <span>Odkud:</span> nahrává pořadatel k článkům a lodím
          </dd>
          <dd>
            <span>Proč:</span> aby web nebyl jen tabulka čísel
          </dd>
        </div>
      </dl>

      {/* Krátké znění (Filip, 9. 12. 2026: texty pro uživatele, ne pro
          analytika). Každé tvrzení dál odpovídá kódu podle hlavičky výš;
          oddíl o poloze musí zůstat — Google Play ho žádá u appky
          s polohou na pozadí. */}
      <h2>Co je veřejné</h2>
      <p>
        Jméno lodi, kategorie a kormidelník — jsou to sportovní výsledky. Jméno majitele
        a kontakty veřejné nejsou nikdy.
      </p>

      <h2>Poloha lodi</h2>
      <p>
        Polohu sbírá jen <b>mobilní appka</b>, a jen když posádka sama spustí záznam
        při závodě. Běží i se zhasnutým displejem, proto appka chce oprávnění „Vždy".
        Mimo okno regaty nezaznamenává nic. Trasa patří lodi, ne tvému účtu.
      </p>
      <p>
        Výjimka: pořadatel, který v appce staví trať, sdílí polohu, dokud má otevřenou
        obrazovku zaměření bójky. Ukládá se jen poloha bójky.
      </p>

      <h2>Kdo trasu vidí</h2>
      <dl className="udaje">
        <div>
          <dt>Divák na webu</dt>
          <dd>jen když to rozhodčí povolí a jede rozjížďka; zjednodušenou na bod za 15 s</dd>
        </div>
        <div>
          <dt>Posádka na palubě</dt>
          <dd>podle rozhodčího: nic, jen sebe (výchozí), nebo i ostatní</dd>
        </div>
        <div>
          <dt>Pořadatel a rozhodčí</dt>
          <dd>vždy — je to podklad k rozhodnutí a k protestu</dd>
        </div>
      </dl>
      <p>
        Záznam vypneš odebráním oprávnění v nastavení telefonu, jednotlivý záznam
        smažeš v appce. Nahrané trasy smažeme na požádání.
      </p>

      <h2>Jak dlouho</h2>
      <ul>
        <li>
          <b>Kontakty</b> — do konce následující sezóny (z roku 2026 zmizí 1. 1. 2028),
          mažou se samy.
        </li>
        <li>
          <b>Výsledky a fotky</b> — zůstávají. Nechceš-li být na fotce, ozvi se.
        </li>
        <li>
          <b>Trasy</b> — dokud nepožádáš o smazání.
        </li>
        <li>
          <b>Účet</b> — dokud ho máš.
        </li>
      </ul>

      <h2>Kde to leží</h2>
      <p>
        Server a databáze v Německu (Hetzner), fotky v Cloudflare R2, účty na{" "}
        <code>ucty.klihovka.cz</code>. Nikomu dalšímu se nic nedává — web nemá reklamu
        ani měření návštěvnosti.
      </p>

      <h2>Cookies</h2>
      <p>
        Jen funkční: přihlášení, světlý nebo tmavý vzhled, zvolený pohled kalendáře
        a krátce (nejvýš hodinu) rozepsaný formulář nebo kód. Nic z toho nesleduje,
        kam chodíš.
      </p>

      <h2>Co si můžeš vyžádat</h2>
      <p>
        Výpis, opravu nebo výmaz.{" "}
        {KONTAKT_UDAJE ? (
          <>
            Piš na <a href={`mailto:${KONTAKT_UDAJE}`}>{KONTAKT_UDAJE}</a> nebo
            pořadateli regaty.
          </>
        ) : (
          <>Piš pořadateli regaty — kontakt je na jeho stránce.</>
        )}
      </p>
    </Boky>
  );
}
