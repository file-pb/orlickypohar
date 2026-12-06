# Bezpečnost a rizika — kolo 3

## Rozhodnutí

- **γ — hlas 1 (pravdivá hláška).** Nesedí-li heslo, utajení by stálo
  přerušení u každého nováčka. Výčet zpomalí limit na adresu (ζ2) a mail
  majiteli.
- **δ — hlas 1 (pozvánka telefonu bez účtu).** Papír je veřejný a kód na
  něm platí pro celou posádku (`KodySprava.cs:79`, bez stropu). Kdyby
  zakládal účty, dostal by účet u lodi každý, kdo stál u stolu. Otevře-li
  pozvánka na iPhonu web místo appky, nemám proti tomu nic.
- **ε — ověřeno v konfiguraci. Limit webu jde podvrhnout, „nebrzdí nic“
  platilo jen zčásti.** Řetěz je Cloudflare → Traefik → nginx `cache` →
  web:
  - Traefik **věří** rozsahům Cloudflaru, takže příchozí `X-Forwarded-For`
    nechá a jen k němu připojí svou adresu. Dokládá to
    `platform/stack/docker-compose.yml:41–42` (`env_file
    cloudflare-ips.env`) a `platform/scripts/cloudflare-ranges.sh:24–25`
    (`…WEBSECURE_FORWARDEDHEADERS_TRUSTEDIPS`).
  - Nginx hlavičku přepošle beze změny (`deploy/cache/default.conf:143`).
  - Web vezme **první** položku (`web/lib/limit-ip.ts:22`). Tu napsal
    klient, protože Cloudflare hlavičku od klienta nechá a svou adresu
    připojí za ni. To vím z dokumentace Cloudflaru, v tomhle běhu jsem to
    neměřil.
  - Poctivý návštěvník tedy dostane svou IP a limit na něj platí. Skript
    s jinou vymyšlenou hlavičkou u každého požadavku limit obejde.
  - Co přitom brzdí: Traefik a nginx klíčují podle `Cf-Connecting-Ip`, a ten
    podvrhnout nejde (`platform/stack/traefik/dynamic/middleware.yml:27`,
    `default.conf:57–60`). Nepřihlášený POST na `…/prihlaska/odeslat`
    ale **mine i zónu `render`**, protože ta má pro požadavek bez cookie,
    `rsc` a `authorization` prázdný klíč (`default.conf:90–93`). Jediná
    skutečná brzda je tak Traefikův `ratelimit-standard`: 30 požadavků za
    sekundu, rezerva 100, na jednu IP (`middleware.yml:18–19`).
  - **Oprava je na jeden řádek:** `ipZPozadavku` má číst `cf-connecting-ip`,
    stejně jako Traefik a nginx.
  - Neověřeno zůstává jen to, že na serveru soubor `cloudflare-ips.env`
    skutečně leží. V repozitáři není, generuje se na stroji. Kdyby chyběl,
    platí opak: všichni za jedním okrajem Cloudflaru sdílejí jednu IP.
- **ζ — bez námitky, k ζ2 doplňuju jedno číslo.** Platforma od 6. 12.
  2026 drží **globální strop 30 mailů za hodinu** (rezerva 20) na poštu
  ze Zitadelu a co je nad strop, zahodí (`platform/scripts/egress.sh`,
  commit `6a9f8df`). Schránku u Zoneru to chrání. Zároveň to ale znamená,
  že skript s ~30 přihláškami za hodinu na vymyšlené adresy **vyčerpá
  poštu všem**. Ověřovací mail ani obnova hesla pak nedojdou nikomu
  a obrazovka přitom řekne „poslali jsme ti mail“. Limit na adresu z ζ2
  proto nestačí. Musí k němu limit na skutečnou IP (`Cf-Connecting-Ip`)
  **před** voláním `zalozUcet`, aby jeden skript nesnědl strop všech.

## Co nesmí spadnout pod stůl

Zahozený mail nad stropem je tiché selhání: Zitadel chybu webu nevrátí
a člověk čeká na mail, který nepřijde. Správa má ukázat počet zahozených
spojení (`egress.sh --stav`, DPT=587). Úklid účtů bez lodi (D) má běžet
dřív, než se otevře kód posádky.

## Výhrada

Žádná. Nesouhlas s γ 2 je zapsaný výš jako hlas, ne jako výhrada.
