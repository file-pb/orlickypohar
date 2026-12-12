"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Nahrání hlasové odpovědi z mikrofonu.
 *
 * <b>Hlas je nosná část dotazníku, ne doplněk.</b> Miloš odpovídá hlasem
 * a je v tom výborný: osm otázek vyřídil třinácti nahrávkami za třináct
 * minut. Proto je tlačítko u každé otázky a ne schované někde pod
 * „pokročilé".
 *
 * <b>Jediné místo téhle obrazovky s javascriptem</b>, stejně jako cílová
 * obrazovka ve výsledcích: mikrofon bez něj nejde. Zaškrtnutí a text se
 * ukládají obyčejným formulářem, takže na telefonu bez javascriptu
 * zůstanou funkční.
 *
 * <b>Formát se nevnucuje.</b> Chrome nahrává Opus ve WebM, Safari na
 * iPhonu AAC v MP4 — a na čí telefon odpověď přijde, nevíme. Prohlížeči se
 * proto nabídne, co umí, a server si formát pozná z obsahu
 * (`Dotazovani.PoznejZvuk`). Vnucovat jeden by znamenalo, že na polovině
 * telefonů nahrávání nejde a nikdo nepozná proč.
 *
 * <b>Vybuzení</b> (12. 12. 2026): během nahrávání se kreslí úroveň
 * z `AnalyserNode` nad týmž proudem, který jde do `MediaRecorder`. Běžící
 * čas říká jen to, že se nahrává — ne že mikrofon něco slyší. Po třech
 * vteřinách ticha přibude věta, ať člověk nemluví do vypnutého mikrofonu.
 *
 * <b>Přepis</b> (Filip, 12. 12. 2026, varianta a): rozpoznávání řeči
 * v prohlížeči (`SpeechRecognition`, `cs-CZ`) běží vedle nahrávání a píše
 * rovnou do pole „Odpověď textem" — tam se dá opravit a uloží se obyčejným
 * formulářem. Zvuk pro přepis posílá prohlížeč svému poskytovateli
 * (Chrome Googlu, Safari Applu), ne náš server. Firefox rozpoznávání nemá:
 * nahrávka se uloží i tak a pole zůstane, jak bylo. Selhání přepisu nikdy
 * nezastaví nahrávání — nahrávka je to, co platí.
 */

/** Co prohlížeči nabídnout, v pořadí podle toho, co je menší. */
const FORMATY = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/mpeg",
];

/** Pod touhle úrovní (dBFS) je to ticho. Šum místnosti bývá kolem −60. */
const PRAH_TICHA_DB = -50;
/** Jak dlouho ticho trvá, než se o něm řekne. */
const TICHO_MS = 3000;

type Stav = "pripraveno" | "nahravam" | "posilam" | "chyba";
type Prepis = "nic" | "bezi" | "hotovo" | "prazdny" | "neumi" | "selhal";

// `SpeechRecognition` není ve standardních typech DOM. Stačí, co se tu volá.
type Rozpoznavani = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: VysledekRozpoznani) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type VysledekRozpoznani = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

function tvurceRozpoznavani(): (new () => Rozpoznavani) | null {
  const w = window as unknown as Record<string, unknown>;
  return ((w.SpeechRecognition ?? w.webkitSpeechRecognition) as
    | (new () => Rozpoznavani)
    | undefined) ?? null;
}

export function Hlas({
  serie,
  sada,
  kod,
  pole,
}: {
  serie: string;
  sada: string;
  /** Kód otázky, ke které nahrávka patří. */
  kod: string;
  /** `id` pole „Odpověď textem", kam jde přepis. */
  pole: string;
}) {
  const router = useRouter();
  const [stav, setStav] = useState<Stav>("pripraveno");
  const [chyba, setChyba] = useState<string | null>(null);
  const [sekund, setSekund] = useState(0);
  const [umi, setUmi] = useState(true);
  const [ticho, setTicho] = useState(false);
  const [prepis, setPrepis] = useState<Prepis>("nic");

  const zapisovac = useRef<MediaRecorder | null>(null);
  const kusy = useRef<Blob[]>([]);
  const zacatek = useRef(0);

  // Vybuzení: zvukový kontext, smyčka kreslení a sloupec, do kterého se
  // kreslí přímo — šedesát překreslení Reactu za vteřinu by bylo zbytečných.
  const kontext = useRef<AudioContext | null>(null);
  const smycka = useRef(0);
  const sloupec = useRef<HTMLSpanElement | null>(null);

  // Přepis: rozpoznávání, text pole před nahráváním, hotové věty a jestli
  // vůbec něco přišlo.
  const rozpoznavani = useRef<Rozpoznavani | null>(null);
  const zaklad = useRef("");
  const hotove = useRef("");
  const neco = useRef(false);
  const nahravani = useRef(false);

  // `MediaRecorder` nemá starý prohlížeč a `getUserMedia` chybí i na
  // nezabezpečeném připojení. Tlačítko, které nic neudělá, je horší než
  // věta, že to tady nejde.
  useEffect(() => {
    setUmi(
      typeof MediaRecorder !== "undefined" &&
        Boolean(navigator.mediaDevices?.getUserMedia),
    );
  }, []);

  // Běžící čas nahrávky.
  useEffect(() => {
    if (stav !== "nahravam") return;
    const tik = setInterval(
      () => setSekund(Math.round((Date.now() - zacatek.current) / 1000)),
      250,
    );
    return () => clearInterval(tik);
  }, [stav]);

  // Zhasnutá karta nebo odchod ze stránky uprostřed nahrávání nesmí nechat
  // mikrofon zapnutý.
  useEffect(
    () => () => {
      nahravani.current = false;
      zapisovac.current?.stream.getTracks().forEach((t) => t.stop());
      zastavVybuzeni();
      rozpoznavani.current?.abort();
    },
    [],
  );

  function spustVybuzeni(proud: MediaStream) {
    try {
      const ctx = new AudioContext();
      void ctx.resume();
      const analyzator = ctx.createAnalyser();
      analyzator.fftSize = 1024;
      ctx.createMediaStreamSource(proud).connect(analyzator);
      kontext.current = ctx;

      const vzorky = new Float32Array(analyzator.fftSize);
      let posledniZvuk = performance.now();
      let mlci = false;

      const kresli = () => {
        analyzator.getFloatTimeDomainData(vzorky);
        let soucet = 0;
        for (const v of vzorky) soucet += v * v;
        const db = 20 * Math.log10(Math.sqrt(soucet / vzorky.length) || 1e-8);
        // −60 dB je prázdný sloupec, −10 dB plný. Hlas z telefonu u pusy
        // bývá kolem −25, takže sloupec při řeči sahá přes polovinu.
        const uroven = Math.min(1, Math.max(0, (db + 60) / 50));
        if (sloupec.current) sloupec.current.style.transform = `scaleX(${uroven})`;

        const ted = performance.now();
        if (db > PRAH_TICHA_DB) posledniZvuk = ted;
        const nyniMlci = ted - posledniZvuk > TICHO_MS;
        if (nyniMlci !== mlci) {
          mlci = nyniMlci;
          setTicho(nyniMlci);
        }
        smycka.current = requestAnimationFrame(kresli);
      };
      smycka.current = requestAnimationFrame(kresli);
    } catch {
      // Bez Web Audio se nahrává dál, jen bez sloupce.
    }
  }

  function zastavVybuzeni() {
    cancelAnimationFrame(smycka.current);
    void kontext.current?.close().catch(() => {});
    kontext.current = null;
  }

  function spustPrepis() {
    const Tvurce = tvurceRozpoznavani();
    const textarea = document.getElementById(pole) as HTMLTextAreaElement | null;
    if (!Tvurce || !textarea) {
      setPrepis("neumi");
      return;
    }

    zaklad.current = textarea.value.trimEnd();
    hotove.current = "";
    neco.current = false;

    const zapis = (rozpracovane: string) => {
      const novy = (hotove.current + rozpracovane).trim();
      if (!novy) return;
      textarea.value = [zaklad.current, novy].filter(Boolean).join("\n\n");
      textarea.scrollTop = textarea.scrollHeight;
      neco.current = true;
      // Poslední věta umí dojít až po zastavení.
      if (!nahravani.current) setPrepis("hotovo");
    };

    const bezPrepisu = () => {
      rozpoznavani.current = null;
      setPrepis("selhal");
    };

    const spust = () => {
      const r = new Tvurce();
      r.lang = "cs-CZ";
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        let rozpracovane = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const kus = e.results[i];
          if (kus.isFinal) hotove.current += kus[0].transcript.trim() + " ";
          else rozpracovane += kus[0].transcript;
        }
        zapis(rozpracovane);
      };
      r.onerror = (e) => {
        // Ticho (`no-speech`) a přerušení nejsou chyba, ostatní ano:
        // odmítnutá služba, žádná síť, obsazený mikrofon.
        if (e.error === "no-speech" || e.error === "aborted") return;
        bezPrepisu();
      };
      // Chrome rozpoznávání po chvíli ticha sám ukončí. Dokud se nahrává,
      // pustí se znovu; hotové věty zůstávají.
      r.onend = () => {
        zapis("");
        if (nahravani.current && rozpoznavani.current === r) {
          try {
            spust();
          } catch {
            bezPrepisu();
          }
        }
      };
      rozpoznavani.current = r;
      r.start();
    };

    try {
      spust();
      setPrepis("bezi");
    } catch {
      bezPrepisu();
    }
  }

  async function zacni() {
    setChyba(null);
    setTicho(false);
    setPrepis("nic");
    try {
      const proud = await navigator.mediaDevices.getUserMedia({ audio: true });
      const typ = FORMATY.find((t) => MediaRecorder.isTypeSupported(t));
      // Bez `mimeType` si prohlížeč vybere sám — a to je správně, protože
      // nevyjmenovaný formát je pořád lepší než odmítnuté nahrávání.
      const zapis = new MediaRecorder(proud, typ ? { mimeType: typ } : undefined);

      kusy.current = [];
      zapis.ondataavailable = (e) => {
        if (e.data.size > 0) kusy.current.push(e.data);
      };
      zapis.onstop = () => {
        proud.getTracks().forEach((t) => t.stop());
        void posli(new Blob(kusy.current, { type: zapis.mimeType }));
      };

      zapisovac.current = zapis;
      zacatek.current = Date.now();
      setSekund(0);
      // Po vteřinových kusech: dlouhá odpověď se tak nedrží celá v paměti
      // a zastavení nemá co dohánět.
      zapis.start(1000);
      nahravani.current = true;
      setStav("nahravam");
      spustVybuzeni(proud);
      spustPrepis();
    } catch (e) {
      setStav("chyba");
      setChyba(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Prohlížeč nepustil mikrofon. Povol ho v nastavení stránky a zkus to znovu."
          : "Mikrofon se nepodařilo zapnout. Odpověz prosím textem.",
      );
    }
  }

  function skonci() {
    nahravani.current = false;
    setStav("posilam");
    setTicho(false);
    zastavVybuzeni();
    // `stop`, ne `abort`: rozpracovaná věta se ještě dopíše.
    rozpoznavani.current?.stop();
    setPrepis((p) => (p === "bezi" ? (neco.current ? "hotovo" : "prazdny") : p));
    zapisovac.current?.stop();
  }

  async function posli(nahravka: Blob) {
    if (nahravka.size === 0) {
      setStav("chyba");
      setChyba("Nahrávka je prázdná. Zkus to prosím znovu.");
      return;
    }

    const telo = new FormData();
    // Koncovka jen kvůli tomu, aby soubor šel otevřít ručně; server formát
    // pozná z obsahu.
    telo.set("nahravka", nahravka, `odpoved-${kod}.${koncovka(nahravka.type)}`);
    telo.set("sekund", String(Math.max(1, Math.round((Date.now() - zacatek.current) / 1000))));

    try {
      const odpoved = await fetch(
        `/sprava/${encodeURIComponent(serie)}/oponentura/${encodeURIComponent(sada)}` +
          `/nahravky/${encodeURIComponent(kod)}`,
        { method: "POST", body: telo },
      );

      if (!odpoved.ok) {
        const telo = (await odpoved.json().catch(() => null)) as { error?: string } | null;
        setStav("chyba");
        setChyba(telo?.error ?? `Uložení se nepovedlo (${odpoved.status}).`);
        return;
      }

      setStav("pripraveno");
      setSekund(0);
      // Nahrávka se pak vypisuje ze serveru jako všechno ostatní — vlastní
      // seznam v prohlížeči by byl druhá pravda o tom, co je uložené.
      // Pole s přepisem je neřízené, takže ho obnovení nepřepíše.
      router.refresh();
    } catch {
      setStav("chyba");
      setChyba("Odeslání se nepovedlo. Zkus to prosím znovu.");
    }
  }

  if (!umi)
    return (
      <p className="poznamka">
        Tenhle prohlížeč neumí nahrávat z mikrofonu. Odpověz prosím textem.
      </p>
    );

  return (
    <div className="hlas">
      {stav === "nahravam" ? (
        <button type="button" className="hlas-stop" onClick={skonci}>
          Zastavit a uložit
        </button>
      ) : (
        <button
          type="button"
          className="hlas-start"
          onClick={() => void zacni()}
          disabled={stav === "posilam"}
        >
          {stav === "posilam" ? "Ukládám…" : "Odpovědět hlasem"}
        </button>
      )}

      {stav === "nahravam" && (
        <div className={`hlas-panel${ticho ? " ticho" : ""}`}>
          <span className="hlas-cas">
            <span className="hlas-tecka" aria-hidden="true" />
            {cas(sekund)}
          </span>
          <span className="hlas-uroven" aria-hidden="true">
            <span ref={sloupec} />
          </span>
          <span className="hlas-bezi" role="status">
            {ticho
              ? "Neslyším tě — mluvíš do správného mikrofonu?"
              : "Nahrávám — mluv a pak dej zastavit."}
          </span>
        </div>
      )}

      {prepis === "bezi" && stav === "nahravam" && (
        <span className="hlas-prepis">Přepis se píše do pole Odpověď textem.</span>
      )}
      {prepis === "hotovo" && (
        <span className="hlas-prepis">
          Přepis je v poli Odpověď textem. Oprav ho a dej Uložit odpověď.
        </span>
      )}
      {prepis === "prazdny" && (
        <span className="hlas-prepis">Přepis nic nezachytil, nahrávka se uloží i tak.</span>
      )}
      {prepis === "neumi" && (
        <span className="hlas-prepis">
          Přepis tenhle prohlížeč neumí, nahrávka se uloží i tak.
        </span>
      )}
      {prepis === "selhal" && (
        <span className="hlas-prepis">Přepis se nerozběhl, nahrávka se uloží i tak.</span>
      )}
      {chyba && (
        <span className="hlas-chyba" role="alert">
          {chyba}
        </span>
      )}
    </div>
  );
}

/** `audio/webm;codecs=opus` → `webm`. */
function koncovka(typ: string) {
  const zaklad = typ.split(";")[0];
  return (
    {
      "audio/webm": "webm",
      "audio/ogg": "ogg",
      "audio/mp4": "m4a",
      "audio/mpeg": "mp3",
      "audio/wav": "wav",
    }[zaklad] ?? "bin"
  );
}

const cas = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
