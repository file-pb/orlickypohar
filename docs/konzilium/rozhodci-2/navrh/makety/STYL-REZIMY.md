# Režimy maket: světlý web a tmavá appka (doplněk k STYL.md)

STYL.md kreslí web tmavě a appku světle. Tenhle soubor zapisuje barvy
pro druhý režim každé vrstvy, jak je používají varianty `-Svetly`
a `-Tmava` a stavy `…BezSignalu`. Všechny hodnoty jsou převzaté
z kódu, žádná není vymyšlená. Výjimkou jsou dvě podkladové plochy
hlášek, které jsou označené jako **nové**.

Kontrast je změřený podle WCAG 2.1 (relativní jas), 5. 12. 2026.
Text musí mít ≥ 4,5:1, obrys ovládacího prvku ≥ 3:1. Písmo má
nejméně 12 px.

## Světlý web — `web/app/globals.css`, `:root`

| role | token | hodnota | měřeno na | kontrast |
|---|---|---|---|---|
| pozadí | `--pozadi` | #fbfaf8 | — | — |
| karta | `--papir` | #ffffff | — | — |
| okraj karty (dekorace, ne ovládání) | `--linka` | #e2e0dc | — | — |
| text | `--text` | #1a1d21 | pozadí | 16,21 |
| tlumený text | `--tlumeny` | #5d666f | pozadí / karta | 5,60 / 5,84 |
| obrys tlačítka a pole | `--tlumeny` | #5d666f | karta | 5,84 (≥ 3) |
| akcent, odkaz | `--voda` | #1f6f8b | karta | 5,67 |
| plné tlačítko | bílá na `--voda` | #ffffff / #1f6f8b | — | 5,67 |
| nevratné (2. klepnutí) | bílá na `--stav-zruseny` | #ffffff / #a8433a | — | 5,95 |
| chyba, písmo | `--stav-zruseny` na ploše hlášky | #a8433a / #f8ebe9 **nové** | — | 5,12 |
| v pořádku, hláška | `--stav-vypsany` na ploše hlášky | #1c7d4d / #eaf3ee **nové** | — | 4,54 |

## Tmavá appka — `app/src/constants/theme.ts`, `dark`

| role | klíč | hodnota | měřeno na | kontrast |
|---|---|---|---|---|
| pozadí | `pozadi` | #14171a | — | — |
| karta | `papir` | #1b1f23 | — | — |
| okraj karty (dekorace) | `linka` | #2c3238 | — | — |
| text | `text` | #edeae5 | karta | 13,81 |
| tlumený text | `tlumeny` | #9aa3ac | pozadí / karta | 7,03 / 6,48 |
| obrys tlačítka, dlaždice, přepínač | `tlumeny` | #9aa3ac | karta | 6,48 (≥ 3) |
| plné tlačítko (inverzní) | `pozadi` na `text` | #14171a / #edeae5 | — | 14,99 |
| odkaz, trať | `voda` | #6bb3cc | karta | 7,06 |
| bez signálu, výstraha | `vystraha` | #c9922f | karta | 6,03 |
| nevratné (2. klepnutí) | `pozadi` na `stavZruseny` | #14171a / #e2726a | — | 5,87 |

Plné tlačítko appky je inverzní (text na barvě písma), jako `#14171a`
s bílou ve světlé appce. Bílé písmo na `voda` #6bb3cc by mělo jen
2,35:1, proto se v tmavé appce nepoužívá.

Stavy `…BezSignalu` jsou ve světlé appce, `theme.ts` `light`:
`vystraha` #8a5000 na kartě 6,51, na `zvyrazneni` 5,72; ostatní hodnoty
jsou stejné jako ve světlém webu.

## Pilulky stavů — mapa P4 (pět barev), měřeno na pilulce

Podklad pilulky je `zvyrazneni`: světle #f3f0ea, tmavě #232830.

| význam (barva) | slova | světle: barva → kontrast | tmavě: barva → kontrast |
|---|---|---|---|
| čeká na tebe | čeká na schválení · čeká na zapsání · opravuje se¹ · nehlásí se | `--pozor-pismo` #a05d00 → 4,55 (appka `vystraha` #8a5000 → 5,72) | web `--pozor` #e8a33d → 6,87 · appka `vystraha` #c9922f → 5,39 |
| čeká na druhého (čárkovaný obrys) | vrácená k doplnění · zapsaná · předběžné · předává se — čeká na potvrzení | `--tlumeny` #5d666f → 5,14 | `tlumeny` #9aa3ac → 5,79 |
| v pořádku | v poháru · po prezenci · vykonán · vysílá · pomáhá | `--stav-vypsany` #1c7d4d → 4,51 | #58c98c → 7,16 |
| platí venku | uznané | `--voda` #1f6f8b → 4,98 | #6bb3cc → 6,31 |
| mimo hru (plná šedá) | odmítnutá · deaktivovaná · zrušená · vzat zpět | `--pozadi` na `--tlumeny` #fbfaf8/#5d666f → 5,60 | `pozadi` na `tlumeny` #14171a/#9aa3ac → 7,03 |
| druh, ne stav (obrys bez barvy) | host · do poháru · velí {jméno} | `--text` na průhledné, obrys `--tlumeny` → 16,21 | `text`, obrys `tlumeny` → 14,99 |

¹ *Opravuje se* a *nehlásí se* zařadily varianty do „čeká na tebe“.
Návrh k posouzení konzilia: mapa P4 je výslovně nejmenuje.

Pilulka velení *velíš ty* je inverzní (`pozadi` na `text`, 14,99).
Barva patří stavu, ne divákovi (ZÁVĚR bod 9). „Je to na tobě“ neříká
pilulka, ale počítadlo *Co teď*.

## Co se oproti dnešním maketám mění

- Žlutá #e0b04f (2,00:1 na bílé) a výstraha #c98a12 jako písmo
  (2,95:1) se nepoužívají.
- Obrysy ovládacích prvků mají barvu `tlumeny`, ne `linka`. `linka`
  má jen 1,32:1 světle a 1,39:1 tmavě a zůstává jen pro okraje karet.
- Šeď tmavé sady (#9aa3ac) se ve světlé appce nepoužívá. Světle platí
  `tlumeny` #5d666f.
