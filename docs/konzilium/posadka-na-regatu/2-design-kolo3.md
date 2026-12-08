# 2-design — kolo 3

## Rozhodnutí

- **δ** — Souhlasím s pořadím 1–4. Bod 1 z mého oboru zahrnuje i to, že
  karta závodníka (`zavodnik.tsx` ř. 271–290) dostane vlastní viditelný
  stav „neposílá“ v `stavZruseny` (`theme.ts` ř. 29, 49) místo jména.
  Jinak by appka měla důvod ze serveru, ale neměla by ho kde ukázat.
  **Bod 5: odložit.** Trasu neovlivní (3-ux). Na kartě prezence by navíc
  přidal `.rp-duvod` řádky na lodě, které jsou na místě, a ty by na 390 pt
  zvětšily řádek listiny laděný na 56 px (`globals.css` ř. 7848) dřív,
  než bude jasné, jak často konflikt vůbec nastane.

## Co nesmí spadnout pod stůl

Kostičky baterie v přehledu prezence mají napevno zelenou
(`globals.css` ř. 7884), takže telefon, jehož trasa se nepřijímá nebo
visí ve sporu dvou poloh (α), musí dostat `--stav-zruseny`, jinak bude
s plnou baterií vypadat jako fungující. Stav „dva telefony, dvě místa“ se
na telefonu nesmí ukazovat jen piktogramem, protože dnešní `Fakt`
s ikonou `signal` (`karta.tsx` ř. 343–373) je od „na trackeru ji nevidíme“
k nerozeznání, když text skrývá ř. 7894–7896.
