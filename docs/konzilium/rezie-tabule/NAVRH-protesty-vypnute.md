# Návrh: tabule u regaty s vypnutými protesty

**Stav: návrh, čeká na Filipovo schválení.** Kód tabule se nezměnil
(AGENTS.md, pravidlo 8). Zadání Filip, 12. 12. 2026: věta o protestech
u předběžných výsledků se má při vypnutých protestech schovat všude,
tabuli ukázat nejdřív jako návrh.

Co už platí bez tabule: veřejná stránka výsledků regaty, appka a správa
při vypnutých protestech píšou *„Do uznání se ještě mohou změnit."*
API to vydává v detailu regaty jako `protestyZapnute` — tentýž zdroj,
ze kterého tabule skládá svůj snímek (`web/lib/tabule.ts:190`, `snimekZavodu`).

## Kde tabule o protestech mluví

Na tabuli je to **jediné místo**: druhý řádek pruhu „Předběžné výsledky"
v panelu výsledků. Prošel jsem všechny kotvy z pravidla 8
(`tabule/*.tsx`, `lib/{tabule,rezie-tabule,rozjizdky-tabule,tabule-udalosti}.ts`);
jiné „protest" tam je jen v komentářích (`tabule/page.tsx:26`,
`lib/rezie-tabule.ts:82`), divák ho nevidí.

| # | Teď (kód) | Návrh při vypnutých protestech |
|---|---|---|
| 1 | `web/app/serie/[slug]/zavody/[zavod]/tabule/vysledky.tsx:98` — `<PruhUznani uznani={snimek.uznani} poznamka={snimek.poznamkaUznani} />`; pruh bez `protesty` vezme výchozí `true`, takže `web/lib/uznani-pruh.ts:128` vypíše **„Po protestech se ještě mohou změnit."** i u regaty, kde se protestovat nedá | Druhý řádek **„Do uznání se ještě mohou změnit."** Titulek, obrys, poznámka rozhodčího i pořadí panelů beze změny. |

**Proč:** u regaty bez protestů slibuje dnešní věta něco, co nenastane —
divák u televize čeká na protesty, které nikdo podat nemůže.

**Co se mění pro diváka:** jen slova druhého řádku pruhu. Řádek zůstává
jeden (32 znaků místo 36), takže pod pruhem se nic neposune; čárkovaný
rámeček se může zúžit o pár znaků. Rozvržení, pořadí panelů ani karusel
se nemění. U zapnutých protestů (výchozí stav) zůstane tabule beze změny.

## Jak by se to postavilo (až po schválení)

Dvě řádky, obě aditivní:

1. `web/lib/tabule.ts` — do typu `Snimek` pole `protestyZapnute: boolean`
   a ve skládání snímku `protestyZapnute: detail.protestyZapnute !== false`
   (starší API pole nemá → zapnuto, jako dnes).
2. `tabule/vysledky.tsx:98` — pruhu předat `protesty={snimek.protestyZapnute}`.

Slova bere pruh z téhož zdroje jako web a správa (`lib/uznani-pruh.ts`),
takže tabule nedostane vlastní větu.

## Snímky

Mock dne regaty (`DEN_REGATY=1`), Zkušební regata, 1920 × 1080; scratch
mimo repozitář, s příští údržbou stroje zmizí:

- tabule teď, protesty zapnuté — `tabule-ted-protesty-zapnute.png`
- tabule teď, protesty vypnuté (věta o protestech zůstává) — `tabule-ted-protesty-vypnute.png`
- pro srovnání veřejná stránka výsledků s vypnutými, už s novou větou — `verejne-protesty-vypnute.png`

Adresář: `/private/tmp/claude-501/-Users-filipburda-Developer-Anthropic-Claude/c9d940c3-95ca-40a7-9b03-0f66242ec2e7/scratchpad/snimky/`
