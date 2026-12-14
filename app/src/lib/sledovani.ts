/**
 * Co appka ukáže tomu, kdo přišel jenom koukat.
 *
 * <b>Sledování je podlaha appky</b> (Filip, 26. 11. 2026: *„vždycky aspoň
 * to sledování zůstane"*), takže je to u spousty lidí jediná obrazovka,
 * kterou kdy uvidí: nepřihlášenému appka otevře rovnou ji
 * (`lib/rozcestnik.ts`). Až do 26. 11. to byl seznam let, který o sobě
 * v komentáři říkal, že je to *„cesta k regatě pro zkoušení"* — na to, aby
 * si cizí člověk appku nechal v telefonu, je to málo.
 *
 * <b>Pravidla zvlášť od vykreslování</b>, aby se dala ověřit bez telefonu
 * (`app/testy/sledovani.test.ts`). Jsou tu dvě otázky a obě mají jednu
 * správnou odpověď: <b>který ročník</b> a <b>která regata z něj</b>.
 */
import type { SerieShrnuti, ZavodShrnuti } from './api';

/** Den v místním čase, bez hodin — datumy regat jsou kalendářní, ne okamžiky. */
function den(d: Date): number {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/** `2026-05-17` jako týž druh čísla, s jakým počítá `den`. */
function denZIso(iso: string): number {
  const [r, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(r, m - 1, d);
}

/**
 * Který ročník appka ukáže sama od sebe.
 *
 * <b>Ten letošní, jinak nejnovější.</b> Příští ročník bývá v kalendáři
 * dřív, než ten letošní skončí — v listopadu 2026 jsou v API 2026 i 2027 —
 * a kdo přijde kouknout na výsledky, chce ten, který se jede, ne ten, který
 * se teprve plánuje. Jakmile rok přeskočí, přeskočí s ním i tahle volba.
 *
 * Starší ročníky se tím neztrácejí: obrazovka je vypíše pod kalendářem.
 */
export function kterySledovat(serie: SerieShrnuti[], dnes: Date): SerieShrnuti | null {
  if (serie.length === 0) return null;
  const letos = serie.filter((s) => s.rok === dnes.getFullYear());
  const zCeho = letos.length > 0 ? letos : serie;
  return zCeho.reduce((a, b) => (b.rok > a.rok ? b : a));
}

/** Co se o vybrané regatě řekne nahoře. */
export type Kdy = 'dnes' | 'blizi' | 'odjeto';

export type NaRade = { zavod: ZavodShrnuti; kdy: Kdy };

/**
 * Regata, kvůli které má smysl obrazovku otevřít — a čím je zajímavá.
 *
 * Pořadí otázek je pořadí, v jakém se na to ptá člověk: <b>jede se dnes?
 * ne — kdy se jede příště? už nic — jak to dopadlo naposled?</b>
 *
 * <b>Zrušená regata se nenabízí v žádné z těch tří rolí.</b> Dnešní zrušená
 * není „dnes se jede", nejbližší zrušená není, kam se chystat, a odjetá
 * zrušená nemá výsledky (`procNejsouVysledky`). Ukázat ji nahoře by byla
 * jediná věta, která by na té obrazovce lhala.
 *
 * <b>Vícedenní regata se počítá celá.</b> `datumKonce` je u 24hodinovky
 * jiný den než `datum`, takže bez něj by druhý den vypadalo, že se nejede
 * nic.
 */
export function kteraRegata(zavody: ZavodShrnuti[], dnes: Date): NaRade | null {
  const dnesek = den(dnes);
  const zive = zavody.filter((z) => z.stav !== 'Zruseny');
  if (zive.length === 0) return null;

  const probiha = zive.find((z) => {
    const od = denZIso(z.datum);
    const doKdy = z.datumKonce ? denZIso(z.datumKonce) : od;
    return od <= dnesek && dnesek <= doKdy;
  });
  if (probiha) return { zavod: probiha, kdy: 'dnes' };

  const budouci = zive
    .filter((z) => denZIso(z.datum) > dnesek)
    .sort((a, b) => denZIso(a.datum) - denZIso(b.datum));
  if (budouci.length > 0) return { zavod: budouci[0], kdy: 'blizi' };

  // Nic dalšího se nejede. Pak je nejzajímavější poslední odjetá —
  // kvůli výsledkům, ne kvůli termínu.
  const minule = zive
    .filter((z) => denZIso(z.datum) < dnesek)
    .sort((a, b) => denZIso(b.datum) - denZIso(a.datum));
  return minule.length > 0 ? { zavod: minule[0], kdy: 'odjeto' } : null;
}

/**
 * Jedna věta nad regatou. <b>Říká, co se děje, ne jak se ta regata
 * jmenuje</b> — jméno je hned pod tím a dvakrát ho nikdo číst nechce.
 */
export function vetaNaRade(kdy: Kdy): string {
  if (kdy === 'dnes') return 'Dnes se jede';
  if (kdy === 'blizi') return 'Nejbližší regata';
  return 'Naposledy se jelo';
}

/**
 * <b>Přeskočit na příští ročník?</b> (ZA7-8, Filip 14. 12. 2026: rozhodnuto
 * podle doporučení ZA7-d). Když z letošního ročníku už nic nezbývá — dnes
 * se nejede a nic dalšího se nepojede — a zveřejněný je novější, úvod ukáže
 * ten. Jinak by 14. 12. kapitán, který se chce hlásit na rok 2027, viděl
 * jen odjetý ročník bez jediného tlačítka.
 *
 * Vrací ročník, který se má načíst místo `vybrany`, nebo `null`. Bere se
 * <b>nejbližší</b> novější, ne nejnovější: ročník za dva roky by přeskočil
 * ten, na který se teď hlásí.
 */
export function novejsiRocnik(
  serie: SerieShrnuti[],
  vybrany: SerieShrnuti,
  zavodyVybraneho: ZavodShrnuti[],
  dnes: Date,
): SerieShrnuti | null {
  const naRade = kteraRegata(zavodyVybraneho, dnes);
  if (naRade && naRade.kdy !== 'odjeto') return null;
  const novejsi = serie.filter((s) => s.rok > vybrany.rok).sort((a, b) => a.rok - b.rok);
  return novejsi[0] ?? null;
}

/**
 * <b>Řádky kalendáře na úvodu</b> (ZA7-4): nejbližší tři regaty, které se
 * ještě pojedou, dnešní včetně. Zrušené se nepočítají. Po sezóně, kdy nic
 * nadcházejícího není, je jediným řádkem poslední odjetá — jako dřív
 * „Naposledy se jelo".
 */
export function nejblizsiRegaty(zavody: ZavodShrnuti[], dnes: Date, kolik = 3): ZavodShrnuti[] {
  const dnesek = den(dnes);
  const zive = zavody.filter((z) => z.stav !== 'Zruseny');
  const zbyva = zive
    .filter((z) => denZIso(z.datumKonce ?? z.datum) >= dnesek)
    .sort((a, b) => denZIso(a.datum) - denZIso(b.datum));
  if (zbyva.length > 0) return zbyva.slice(0, kolik);
  const naRade = kteraRegata(zavody, dnes);
  return naRade ? [naRade.zavod] : [];
}

/** Co stojí vpravo na řádku regaty a pod ním (ZA2-1, VR1-1). */
export type RadekPrihlasky = 'prihlasit' | 'az-vypise' | null;

/**
 * <b>Přihlásit, nebo věta, nebo nic.</b> Tlačítko má vypsaná regata, která
 * se ještě pojede (ZA2-1). Plánovaná a potvrzená dostane větu „Přihlášky se
 * otevřou, až pořadatel regatu vypíše" (VR1-1). Odjetá, zrušená a dnešní
 * nic: dnes už se přihláška nepodává z kalendáře, ale u stolu.
 *
 * Stav přihlášky lodi (PL4-1) tu zatím není: appka ho bez API-1 zná jen
 * po jednotlivých regatách. Do té doby tlačítko otevře přihlášku na webu
 * (ZA2-4, mezistav), a ta stav ukáže.
 */
export function radekPrihlasky(z: ZavodShrnuti, dnes: Date): RadekPrihlasky {
  if (denZIso(z.datum) <= den(dnes)) return null;
  if (z.stav === 'Vypsany') return 'prihlasit';
  if (z.stav === 'Planovany' || z.stav === 'Potvrzeny') return 'az-vypise';
  return null;
}

/** Věta pod řádkem plánované regaty — stejná jako na webu (VR1-1). */
export const VETA_AZ_VYPISE = 'Přihlášky se otevřou, až pořadatel regatu vypíše.';
