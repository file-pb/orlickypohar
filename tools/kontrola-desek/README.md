# Kontrola desek návrhu tabule

Desky režie tabule (`Main`, `Zavod-mapa`, `Rank`, `Konec`…) jsou plné jmen
lodí, tříd, čísel rozjížděk a míst v poháru. Při kreslení návrhu se část
z nich vymyslela: loď, která v ročníku není, loď u cizí třídy, čtvrtá
rozjížďka na zastávce, která má tři. Na obrázku to nepoznáš — kontrola to
poznat musí.

```bash
python3 tools/kontrola-desek/desky.py <adresář s vyvezenými *.dc.html>
python3 tools/kontrola-desek/sabotaz.py <týž adresář>
```

První vypíše nálezy a skončí nenulově, když nějaký je. Druhý ověří tu
kontrolu: zanese do kopie desky chybu a čeká, že ji kontrola nahlásí.

## Odkud se berou desky

Nejsou v repozitáři. Žijí v návrhu
[Režie tabule — návrh podob](https://claude.ai/artifact/SkU337ZtyHzLLaGjVGj8H4)
a sem se vyvážejí jeho vlastním vývozem do adresáře — ten adresář je
povinný argument. Kopie v repozitáři by byla druhá pravda, která se při první
úpravě návrhu tiše rozejde s první.

Proto je tu `otisk.json`: sha256 každé desky a verze návrhu, nad kterou běh
proběhl. Kontrola první řádkou řekne, jestli dostala tytéž desky. Nesoulad
není chyba — čerstvější vývoz je v pořádku — ale zelený běh nad jinými
deskami nesmí vypadat jako zelený běh nad těmi zapsanými. Posun zápisu:

```bash
python3 tools/kontrola-desek/desky.py <adresář> --zapis <verze návrhu>
```

Verzi vezmi z návrhu (`get_artifact` → `version`); z desek se vyčíst nedá,
tak ji zápis vyžaduje, aby otisk netvrdil starou verzi u nových desek.

## Jestli se to vejde

`desky.py` hlídá čísla, `mereni.mjs` tvar: desku vykreslí v 1920 × 1080 a
řekne, co z ní leze ven.

```bash
npm --prefix tools/dotyk-webu ci            # jednou, Playwright
node tools/kontrola-desek/mereni.mjs <adresář> --snimky /tmp/desky
```

Vypíše, co vyčuhuje ze své karty, které dvě karty se překrývají a co přetéká
desku dolů; s `--snimky` k tomu uloží PNG každé desky. Vzniklo 10. 12. 2026,
když dvě přetečení — třída přes kartu stavu a loď pod rámečkem startovní
listiny — našel Filip okem na hotovém návrhu. Panel prohlížeče na lokální
soubor nástroje nepustí, takže bez tohohle se desky upravují naslepo.

## Odkud se berou očekávaná čísla

Ze **sešitu rozhodčího** (`data/2026-poradi-rozhodci.json`) přes `serie.py`,
který přepočítá pohár stejnými pravidly jako `Features/Bodovani`: škrty,
shoda bodů rozsekaná místy, poslední záchranou české řazení jmen. Jména lodí
a počet rozjížděk na zastávce jdou z `data/2026-nanecisto.json`.

Nikdy z desek. Kontrola, která si očekávání vezme z toho, co kontroluje,
projde vždycky.

Dvě různá pořadí zastávek jsou past: sešit nezná zrušenou Radavskou regatu,
takže jeho `zastavky[]` je o jednu kratší než závody v mocku. Zastávka se
proto hledá podle jména (`serie.index_zastavky`), ne podle indexu v kódu.
`serie.py` je i samostatný skript — spuštěný vypíše pořadí po zastávce.

## Co kontrola vidí

Každý druh je ověřený sabotáží (`sabotaz.py`, 12 případů, všechny zachycené
6. 12. 2026):

| Druh | Co hlídá |
|---|---|
| `?loď` | jméno, které vypadá jako loď, ale v ročníku není — v textu i v datech skriptu |
| `třída` | loď přiřazená k cizí třídě (Race / Nad7m / Pod7m) |
| `místo` | místo ve třídě na zastávce proti sešitu |
| `pohár` | místo v poháru před zastávkou proti sešitu |
| `rozjížďka` | číslo rozjížďky vyšší, než zastávka má |
| `značky` | nevyvážené `<div>` |
| `zástupce` | zbylé `{{ … }}` na statické desce |

Čísla čte třemi cestami, protože desky je píšou třemi způsoby: z dat
v `const … = […]`, z popisku `P 12.` u jména, a ze žebříčku, kde jsou holá
a musí se čít pořadím.

## Co kontrola nevidí

Tohle je ta důležitější polovina. Sabotáž dokazuje, že kontrola chytí, na co
se dívá — nikdy ne, že se dívá na dost:

- body v kartách poháru na desce `Pauza` (holá čísla bez jména sloupce),
- časy, odpočty a počty v panelu rovin,
- cokoliv, co deska jen tvrdí větou,
- jestli se to vejde, jestli je to čitelné a jestli to vypadá dobře.

Řádek `statická deska` znamená, že se na té desce **žádná čísla
neověřovala** — prošla jen kontrolou jmen, tříd a rozjížděk. Nečti ho jako
„v pořádku". A počet ověřených lodí čti: když klesne, deska o data přišla,
i když je u ní `OK`.

## Proč to není v CI

Desky v repozitáři nejsou, takže by úloha neměla co kontrolovat. A i kdyby
se snímek přikomitoval, běh by ověřoval ten snímek, ne návrh — a červenal
by pokaždé, když se mock ročníku legitimně změní. Je to nástroj, který se
pustí u úpravy návrhu, ne hlídka u každého pushe.
