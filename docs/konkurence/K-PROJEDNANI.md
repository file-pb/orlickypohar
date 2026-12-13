# Nápady od konkurence — k projednání

Výběr ze sedmi porovnání (12.–13. 12. 2026, `docs/konkurence/<projekt>.md`).
**Nic z toho není rozhodnuté ani naplánované.** Je to zásobník, ze kterého
Filip vybere. Stejné nápady z víc posudků jsou sloučené do jednoho řádku.

**Hrozba:** všech sedm posudků ji po ověření snížilo na **nízkou**. Žádný
konkurent neřídí den regaty česky od přihlášky po pořadí seriálu.

## Nápady

| # | Nápad | Odkud | Odhad | Pozor |
|---|---|---|---|---|
| 1 | **CSV export výsledků** regaty a pořadí seriálu na veřejné stránce | Sailwave (doporučeno), Kwindoo, Veetr | ½–1 den | otevírá i křížovou kontrolu v Sailwave (č. 12) |
| 2 | **Přehrávka dojeté rozjížďky pod veřejnými výsledky** | TracTrac (doporučeno) | 1–2 dny | tabule se nemění (pravidlo 8); prototyp ve větvi `navrh/prehravka-vysledky` |
| 3 | **Časy úseků / mezičasy u bójí** po rozjížďce, rychlost na úseku | eStela (doporučeno), TracTrac, SailAlign | 2–5 dní | obeplutí z GPS telefonu je ošemetné; staví na č. 2 |
| 4 | **Porovnání dvou lodí v záznamu** rozjížďky | Kwindoo (doporučeno) | 2–3 dny | maketa `docs/makety/porovnani-lodi.html`; na tabuli nesahat |
| 5 | **Karta regaty ke sdílení** — obrázek s trasou, umístěním a logem | SailTies (doporučeno) | 1–2 dny | náčrt ve větvi `navrh/karta-regaty` |
| 6 | **Návrh OCS z trasování** — rozhodčí potvrdí klepnutím | SailAlign (doporučeno) | 2–4 dny | startovní obrazovka je pravidlo 7; přesnost telefonu nejdřív změřit; maketa ve větvi `navrh/ocs-z-trasovani` |
| 7 | **Stav hodin v odpočtu** („čas srovnaný / bez spojení N min") | SailAlign | ½–1 den | pravidlo 7, jen jako srovnání |
| 8 | **Automatický start trackingu** 15 min před rozjížďkou | eStela | 1–2 dny | iOS a poloha na pozadí |
| 9 | **Potvrzení přečtení zprávy kapitánům** | Kwindoo | 2–3 dny | migrace |
| 10 | **Sezóna lodi v číslech** (míle, starty, nejlepší umístění) v Mých lodích | SailTies | 2–3 dny | nepočítat simulované trasy |
| 11 | **Tisková listina výsledků na A4** pro vývěsku | Sailwave | pár hodin | ověřit `@media print` |
| 12 | **Křížová kontrola bodování 2026 v Sailwave** | Sailwave | 1–2 h, bez kódu | potřebuje č. 1 a Windows |
| 13 | **Vložitelný pruh pořadí / overlay pro stream** | SailTies, eStela | ~1 den | jen když o to pořadatel řekne |

## Veetr — podklad pro rozhovor, ne úkol

Domluveno 14. 12. 2026: **Linharta osloví Miloš** a pokusí se nás dostat ke
spolupráci. Z posudku `veetr.md` jsou na stole dva směry:

- **A. Společné API pro data z lodi** (doporučený): Veetr appka s čidlem Vane
  posílá polohu a vítr do API poháru, kontrakt drží pohár. Vítr na tabuli
  a v záznamu rozjížďky bez vlastního BLE modulu.
- **C. Jedno pořadí Orlíku:** Veetr bere výsledky z čtecího API poháru,
  případně referenční sada ročníku pod otevřenou licencí. Ať neexistují dvě
  různá pořadí.

## Otevřené otázky, které se opakují

- **Kdo z flotily jezdí s jinou appkou na trasování** (Kwindoo, eStela,
  SailTies, SailAlign, Veetr)? Dvě GPS na pozadí vybijí baterii a Android
  jednu zabije. Ptá se na to pět posudků; zjistit u prezence nebo u Miloše.
- **Kdy se podívat znovu:** TracTrac Race Manager a SailAlign za půl roku
  (léto 2027), SailTies za rok.
