# Styl maket rozhodčího (druhý běh)

Každá obrazovka = jeden soubor `<ID>.dc.html` v /private/tmp/claude-501/-Users-filipburda-Developer-Anthropic-Claude/c9d940c3-95ca-40a7-9b03-0f66242ec2e7/scratchpad/navrh/r2/
Kostra souboru: přesně jako vzor ../project/R1-CoTed.dc.html (doctype, <script src="./support.js">, <x-dc><helmet><style>, jeden kořenový <div> s pevnou šířkou/výškou, na konci <script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":W,"height":H}}'> s class Component extends DCLogic { renderVals(){return {};} }). Jen inline styly, žádné externí zdroje, žádné obrázky (zástupný šedý box s popiskem [FOTKA]/[MAPA]).

Šířky:
- T (web v telefonu) a A (appka): 390 px, výška 844 (víc jen když obsah nutně roluje, max 1400).
- M (monitor): 1440 × 900. Monitor NENÍ natažený telefon: využij šířku (navigace vlevo nebo nahoře, seznam a detail vedle sebe, tabulka). Písmo 15–16 px, cíle min 36 px.

Barvy:
- Web (M, T) tmavě jako dnešní správa: pozadí #14171a, karta #1b1f23, okraj #2c3238, text #edeae5, tlumený #9aa3ac, akcent #6bb3cc (plné tlačítko, text #1b1f23), zelená #58c98c (v pořádku), žlutá #e0b04f (čeká na druhého / host / předběžné), červená #e2726a (jen nevratné úkony ve druhém klepnutí a chyby). Pilulka stavu: pozadí #232830, tučně 13 px.
- Appka na vodě (A): SVĚTLE (rozhodl Filip: podle telefonu, bez nastavení světle): pozadí #f7f6f3, karta #ffffff, okraj #c9ced3, text #14171a, tlumený #4a5560, plné tlačítko #14171a s bílým textem, výstraha okraj #c98a12, nevratné #b3261e. Dotykové cíle min 48 px, hlavní 56 px. Písmo min 15 px.
- Font: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif. Monospace pro časy a kódy.

Obsah:
- Česky, slova ze slovníku závěru (docs/konzilium/rozhodci/ZAVER.md bod 9): čeká na zapsání · zapsaná · po prezenci · host · předběžné · uznané; sloveso zapsat (přijmout patří trati). Nepiš „požadavek“, „žadatel“, „zamčeno“, „potvrzeno“ (mimo prezenci), „kupec“ — místo role jméno člověka.
- Realistická data: lodě Modrá Laguna, FAR STAR III, Bílý Racek, Orlice, Vlnka, Tučňák, Luna 1, Luna 2; lidé Jan Novák, Petr Svoboda, Eva Malá, Tomáš Dvořák; rozhodčí Miloš K.; pořadatel Pavel R.; regata Jarní vítr (sobota 15. 5., Marina Orlík), pohár 2027. Telefony 777 123 456 apod.
- Odkazy mezi obrazovkami téhož scénáře: <a href="JINE-ID.dc.html"> na hlavních tlačítkách, aby se průchod dal proklikat.
- Dole na každé obrazovce čárkovaný rámeček (border 1px dashed, 13 px, tlumený): „Dnes: … Cíl: … ZÁVĚR bod N / scénář RN.“ — co se liší od dneška a podle čeho je to tak. Max 4 řádky.
- Druhé klepnutí u nevratného úkonu: vlastní obrazovka nebo panel s větou o následku a červeným tlačítkem „Ano, …“ + „Zpět“.
- Nevymýšlej rozhodnutí, která nejsou ve scénáři ani v závěru. Kde je otevřená otázka (⚠️), nakresli nejlepší rozumný návrh a v rámečku napiš „Návrh k posouzení konzilia: …“.

Pojmenování: `<RNN>-<zařízení>-<krátce>.dc.html`, např. `R02-M-Fronta.dc.html`, `R24-A-ZruseniPotvrzeni.dc.html`. RNN dvouciferně.

Vrať seznam desek ve tvaru JSON pole: [{"file":"R02-M-Fronta.dc.html","w":1440,"h":900,"title":"R2 · M Fronta do poháru"}] v pořadí průchodu.
