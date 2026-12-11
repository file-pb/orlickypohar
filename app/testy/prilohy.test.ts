/**
 * Přílohy k protestu (Filip, 12. 12. 2026): limity, které appka řekne dřív,
 * než soubor pošle, a příznak mikrofonu v balíčku. Čisté funkce
 * z `lib/prilohy-pravidla.ts`.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  mikrofonVBalicku, popisPrilohy, popisekIkonky, procNejdeFotka, procNejdeVideo, zbyva,
} from '../src/lib/prilohy-pravidla.ts';

let prosly = 0;
function zkus(nazev: string, f: () => void) {
  try { f(); prosly += 1; console.log('  ok   ' + nazev); }
  catch (e) { console.log('  CHYBA ' + nazev + ': ' + (e as Error).message); process.exitCode = 1; }
}

zkus('video do 60 s a 100 MB projde, MOV taky', () => {
  assert.equal(procNejdeVideo(50 * 1024 * 1024, 60, 'video/mp4'), null);
  assert.equal(procNejdeVideo(1000, 10, 'video/quicktime'), null);
});

zkus('dlouhé, velké nebo cizí video neprojde', () => {
  assert.match(procNejdeVideo(1000, 61, 'video/mp4')!, /60 s/);
  assert.match(procNejdeVideo(100 * 1024 * 1024 + 1, 30, 'video/mp4')!, /100 MB/);
  assert.match(procNejdeVideo(1000, 10, 'video/webm')!, /MP4 nebo MOV/);
});

zkus('fotka nad 15 MB neprojde', () => {
  assert.equal(procNejdeFotka(15 * 1024 * 1024), null);
  assert.ok(procNejdeFotka(15 * 1024 * 1024 + 1));
});

zkus('zbývá nejvýš deset', () => {
  assert.equal(zbyva(0), 10);
  assert.equal(zbyva(10), 0);
  assert.equal(zbyva(12), 0);
});

zkus('popisy a popisek ikonky', () => {
  assert.equal(popisPrilohy('Video', 24), 'Video · 24 s');
  assert.equal(popisPrilohy('Zvuk', 90), 'Záznam · 1:30');
  assert.equal(popisPrilohy('Foto'), 'Fotka');
  assert.equal(popisekIkonky(3), 'Přílohy, 3');
  assert.equal(popisekIkonky(0), 'Přidat přílohu');
});

zkus('mikrofon: dnešní app.json ho nemá, text oprávnění ho zapne', () => {
  const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  assert.equal(mikrofonVBalicku(app.expo), false);
  assert.equal(
    mikrofonVBalicku({ plugins: [['expo-audio', { microphonePermission: 'Mikrofon nahrává záznam k protestu.' }]] }),
    true,
  );
  assert.equal(mikrofonVBalicku(null), false);
});

console.log(`\n${prosly} testů prošlo`);
