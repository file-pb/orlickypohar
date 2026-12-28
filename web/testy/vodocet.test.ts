import assert from "node:assert/strict";
import { naplneni } from "../lib/vodocet.ts";

// Dvojice objem a procento z tabulky Povodí Vltavy, prosinec 2026.
assert.equal(naplneni(353.68).toFixed(2), "21.48");
assert.equal(naplneni(348.71).toFixed(2), "20.03");

// Pod stálým nadržením a v ochranném prostoru se drží v mezích.
assert.equal(naplneni(270), 0);
assert.equal(naplneni(700), 100);

console.log("vodočet: v pořádku");
