# Novinky u regaty

Schválil Filip 16. 12. 2026 (*„Ano, předej"*) nad nákresem. Tohle je zadání
ke stavbě. Staví se jako samostatná změna po NA11 (`jeden-rocnik`).

**Proč:** články regaty se píšou v tabu *Novinky* ročníku, v poli *Kam
patří*. Z okna regaty na ně nic nevede a seznam ročníku se podle regaty
nedá zúžit.

## Teď a návrh

| Místo | Teď | Návrh |
|---|---|---|
| Pruh regaty | sedm dlaždic | osmá, poslední: **Novinky** |
| Seznam článků regaty | není, jen štítek v seznamu ročníku | pod dlaždicí jen články té regaty |
| Nový článek | regata se vybírá ručně | **Napsat článek** má regatu vybranou |
| Po uložení | Novinky ročníku | Novinky té regaty |

## Pravidla

1. Řádek článku: titulek, štítek stavu, *úvodník* u toho, který regatu
   uvádí, a akce **Upravit** a přepnutí stavu (u konceptu *Publikovat*),
   stejné jako v Novinkách ročníku.
2. Z úpravy článku otevřené odsud vede drobeček i návrat zpátky do Novinek
   regaty.
3. Dlaždici vidí jen ten, kdo smí články regaty psát: pořadatel té regaty
   a editor nebo správce ročníku. Rozhodčí bez role editora ne, pokud mu to
   API nedovolí.
4. Bez článků stojí na stránce jedna věta a *Napsat článek*.
5. Články se mění jen na jednom místě v kódu: seznam, formulář i akce se
   sdílejí s Novinkami ročníku, nekopírují.

## Co se nemění

- Tab *Novinky* v ročníku ukazuje dál všechny články pohromadě.
- Okno regaty (kroky dne, praporky, pořadatelský tým, stav regaty).
  Psaní článku není krok dne, není povinné.
- Veřejná stránka regaty a API.

## Hotovo, když

- testy drží viditelnost dlaždice podle rolí a zúžení na regatu;
- v prohlížeči projde nový článek, úprava a publikování s návratem do
  regaty; pruh osmi dlaždic sedí na 375 px i na šířku.
