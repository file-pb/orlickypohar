import assert from "node:assert/strict";
import {
  kamPrihlasit, nejblizsiRegata, patriDoNabidky, pocetNaTahu, radkyLodi, tecka, type LodNaStrance, type RegataNaStrance,
} from "../lib/moje-lode.ts";
import type { MojePrihlaska } from "../lib/radek-kalendare.ts";

function zkus(nazev: string, f: () => void) {
  try { f(); console.log("  ok   " + nazev); }
  catch (e) { console.log("  CHYBA " + nazev + ": " + (e as Error).message); process.exitCode = 1; }
}

const DNES = "2027-06-12";
const z = (slug: string, datum: string, stav: string, datumKonce?: string): RegataNaStrance =>
  ({ slug, nazev: slug, datum, stav, datumKonce });
const ZAVODY = [
  z("jaro", "2027-05-01", "Odjety"),
  z("zrusena", "2027-06-12", "Zruseny"),
  z("dnes", "2027-06-11", "Vypsany", "2027-06-13"),
  z("leto", "2027-07-10", "Vypsany"),
  z("podzim", "2027-09-18", "Potvrzeny"),
];
const lod = (lodId: number, dalsi: Partial<LodNaStrance> = {}): LodNaStrance =>
  ({ lodId, nazev: `L${lodId}`, role: "Kapitan", stav: "Schvalena", ...dalsi });
const p = (lodId: number, zavod: string, stav: MojePrihlaska["stav"], dalsi: Partial<MojePrihlaska> = {}): MojePrihlaska =>
  ({ lodId, zavod, lod: `L${lodId}`, stav, ...dalsi });
const radek = (l: LodNaStrance, pr: MojePrihlaska[] = [], zav = ZAVODY) => radkyLodi([l], pr, zav, DNES)[0];

zkus("nejbližší je i rozjetá vícedenní; zrušená a odjetá ne", () => {
  assert.equal(nejblizsiRegata(ZAVODY, DNES)?.slug, "dnes");
  assert.equal(nejblizsiRegata(ZAVODY, "2027-06-14")?.slug, "leto");
  assert.equal(nejblizsiRegata(ZAVODY, "2027-12-01"), null);
  assert.equal(nejblizsiRegata([z("hotova", DNES, "Odjety")], DNES), null);
});

zkus("do nabídky jen kdo vede dvě lodě; posádka se nepočítá", () => {
  assert.equal(patriDoNabidky([]), false);
  assert.equal(patriDoNabidky([{ role: "Majitel" }, { role: "Posadka" }, { role: "Fanousek" }]), false);
  assert.equal(patriDoNabidky([{ role: "Majitel" }, { role: "Kapitan" }]), true);
});

zkus("vrácená přihláška do poháru je na tahu s důvodem", () => {
  const r = radek(lod(1, { stav: "KDoplneni", duvod: " chybí plachta " }), [p(1, "dnes", "Schvaleno")]);
  assert.equal(r.skupina, "tah");
  assert.deepEqual(r.oprava, { co: "pohar", duvod: "chybí plachta" });
});

zkus("vrácená na pozdější regatu je na tahu, i když dnes jede", () => {
  const r = radek(lod(1), [p(1, "dnes", "Schvaleno"), p(1, "leto", "Vraceno", { duvod: "znak" })]);
  assert.equal(r.skupina, "tah");
  assert.equal(r.oprava?.zavod, "leto");
  assert.equal(r.osa, 2);
});

zkus("vrácená na odjetou, nebo zamčenou regatu na tahu není", () => {
  assert.equal(radek(lod(1), [p(1, "jaro", "Vraceno")]).skupina, "nejede");
  assert.equal(radek(lod(1), [p(1, "leto", "Vraceno", { procNejde: "po rozpravě" })]).skupina, "nejede");
});

zkus("posádka na tahu není nikdy a stav jí dá účast z API", () => {
  const r = radek(lod(1, { role: "Posadka", stav: "KDoplneni", regata: { slug: "dnes", ucast: "Prihlasena" } }));
  assert.equal(r.skupina, "jede");
  assert.equal(r.osa, 2);
});

zkus("osa: podaná 1, schválená 2, na místě 3; účast jiné regaty se nebere", () => {
  assert.equal(radek(lod(1), [p(1, "dnes", "Ceka")]).osa, 1);
  assert.equal(radek(lod(1), [p(1, "dnes", "Schvaleno")]).osa, 2);
  assert.equal(radek(lod(1, { regata: { slug: "dnes", ucast: "Potvrzena" } }), [p(1, "dnes", "Schvaleno")]).osa, 3);
  assert.equal(radek(lod(1, { regata: { slug: "zrusena", ucast: "Potvrzena" } })).osa, 0);
});

zkus("políčko: nedostavená schválená loď nejela", () => {
  assert.equal(tecka(ZAVODY[0], p(1, "jaro", "Schvaleno"), false), "nejela");
  assert.equal(tecka(ZAVODY[0], p(1, "jaro", "Schvaleno"), true), "jela");
  assert.equal(tecka(ZAVODY[0], p(1, "jaro", "Schvaleno")), "jela");
  assert.equal(tecka(ZAVODY[0], undefined), "nejela");
  assert.equal(tecka(ZAVODY[3], p(1, "leto", "Ceka")), "ceka");
  assert.equal(tecka(ZAVODY[3], p(1, "leto", "Vraceno")), "vracena");
  assert.equal(tecka(ZAVODY[3], p(1, "leto", "Neprijato")), "neprihlasena");
});

zkus("přihlásit jde na první vypsanou, kde loď ještě není", () => {
  assert.equal(kamPrihlasit(1, [p(1, "dnes", "Schvaleno")], ZAVODY, DNES)?.slug, "leto");
  assert.equal(kamPrihlasit(1, [p(1, "dnes", null, { procNejde: "zavřeno" })], ZAVODY, DNES)?.slug, "leto");
  assert.equal(kamPrihlasit(1, [p(1, "dnes", "Ceka"), p(1, "leto", "Ceka")], ZAVODY, DNES), null);
});

zkus("číslo v nabídce počítá lodě, ne přihlášky", () => {
  const pr = [p(1, "dnes", "Vraceno"), p(1, "leto", "Vraceno"), p(2, "leto", "Ceka")];
  assert.equal(pocetNaTahu([lod(1), lod(2)], pr, ZAVODY, DNES), 1);
});
