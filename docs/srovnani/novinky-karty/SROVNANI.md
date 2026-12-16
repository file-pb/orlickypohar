# Tab Novinky v kartách

Schválil Filip 16. 12. 2026 (*„Ano, předej"*) nad obrázky v téhle složce.
Staví se po NA13 a sdílí s ním kartu. Články na obrázcích jsou vymyšlené.

![Novinky](1-novinky.png)
![Telefon, vlevo Novinky](2-telefon.png)

## Návrh

| Stav článku | Dlaždice | Osa Rozepsáno → Venku | Vpravo |
|---|---|---|---|
| Koncept | čárkovaná, *nevyšlo* | stojí na Rozepsáno | *Publikovat* |
| Publikováno | zelená, datum vydání | celá zelená | *Venku, vidí ho veřejnost* |
| Skryté | červená, přeškrtnuté datum | Venku, *stažené* | *Vrátit ven* |

1. **Pořadí oddílů:** Rozepsané, Venku, Stažené, sbalené Smazané.
   Prázdný oddíl se neukazuje.
2. **Pod titulkem** je, kam článek patří, úvodník a autor.
3. **Tužka i titulek vedou do úpravy článku.** Stažení a smazání se
   přesunou tam, obojí s druhým klepnutím. Nic z dnešních přechodů stavu
   nesmí zmizet, ani vrácení smazaného jako konceptu.
4. **Napsat článek** je tlačítko nahoře a vidí ho každý, kdo smí psát,
   i když žádný rozepsaný článek není.
5. **Venku se ukáže posledních deset**, starší jsou sbalené s počtem.
6. **Plné tlačítko** u karty má jen první rozepsaný článek.

## Na co pozor

- Stejná stránka slouží obecným článkům (`/sprava/web/clanky`); ty
  ročník ani regatu nemají. Musí fungovat obojí.
- Editor jedné regaty vidí a mění jen to, co mu server pustí.
- Článek s datem vydání v budoucnu: ověř, co s ním dělá server, a karta
  nesmí tvrdit, že ho veřejnost vidí, když ho nevidí.
- NA12 vede z dlaždice regaty do Novinek. Ten vstup musí fungovat dál.

## Hotovo, když

- čistá funkce skládá kartu ze stavu a má testy na každý stav;
- v prohlížeči sedí ročník i obecné články, prázdný i dlouhý seznam,
  375 px i šířka, oba vzhledy.
