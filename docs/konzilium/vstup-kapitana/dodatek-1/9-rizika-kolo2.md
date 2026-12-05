# Bezpečnost a rizika — dodatek 1, kolo 2

Měřítko je fofr. Pojistka, která ke stolu vrací telefonát nebo psaní, je proti zadání, a proto
ji stahuju i u sebe.

## Kde ustupuju

- **F — u stolu se nepředává ani s telefonátem.** V kole 1 (bod 4) jsem chtěl předat jen tehdy,
  když dosavadní majitel stojí vedle nebo zvedne telefon. Telefonát ale stojí 30–60 s, a ty se
  násobí frontou. Platí tedy pravidlo níž: u stolu se loď **zapíše na regatu**, předání rozhodne
  rozhodčí mimo stůl. Výsledky patří lodi, ne majiteli (hlavní závěr bod 9), takže pozdější
  rozhodnutí o vlastníkovi dnešní výsledky nepřepíše.
- **C — párování nemusí začínat v appce.** Začne-li na webu, třeba ve frontě v telefonním
  prohlížeči, stačí **ověřený odkaz** místo vlastního schématu (viz C níž). 3-ux a 1-ergonomie
  tak dostanou svoje 1 K a únik kódu přesto nehrozí.

## Kde držím

**A — primárně lístek a sken, záloha seznam *Přišli dnes*.** Obojí na jedné obrazovce: sken
otevře řádek, bez skenu poslouží seznam s hledáním (1-ergonomie, 5-jachting, 3-ux).
- **Odpověď 2-design a 7-psycholog: stačí kód platný jen dnes?** Ano, a pro bezpečnost není
  potřeba ani to. Lístek nesmí být tajemství. Nese jen číslo přihlášky (nebo 4 znaky na dnešní
  regatu) a sám nic neotevře. Řádek se otevře jen pořadateli, protože je přihlášený a má roli.
  Kdo vyfotí cizí lístek a ukáže ho u stolu, dosáhne nanejvýš toho, že se otevře cizí řádek:
  „Jan Novák, Modrá Laguna“, s fotkou lodi. Ochranu dělá **pohled na člověka a fotku lodi**,
  který u stolu zůstává (shoda 1). Krátký kód platný jen dnes je dobrý proto, že na lístku
  nezůstane trvalý identifikátor, ne proto, že by chránil.
- **Co lístek nesmí:** nést kód k přihlášení appky ani cokoliv, co otevře účet. Obrazovka
  *Ukaž u stolu* a *Otevřít v appce* sice stojí na jedné stránce (3-ux), ale kód k appce nesmí
  být **nikde vidět jako text ani jako QR**. Lístek se ukazuje frontě a pořadateli a jeho fotka
  by jinak byla klíč k účtu (`Klice/KliceUctuSprava.cs:25–31`).
- **Záloha jménem nesmí schvalovat naslepo.** Řádek ukáže fotku nebo znak lodi a konec čísla
  telefonu. Proti podvrhu na cizí jméno ve frontě (kolo 1, bod 2) je to jediná pojistka.

**C — jedna cesta, 1 K a bezpečná. Vlastní schéma s holým kódem ne.**
- **Začátek na webu** (UC7 ve frontě, konec registrace, *Můj účet*): *Otevřít v appce* vede
  na **ověřený odkaz** `https://…/napojeni?kod=…`, tedy na adresu, kterou už QR k napojení
  používá (`lib/klice-uctu.ts:51–61`). S ověřenou doménou (Android App Links, `assetlinks.json`;
  na iPhonu Universal Links) ho otevře jen naše appka. Bez appky skončí na dnešní stránce
  `/napojeni`, která řekne, co dál. Je to 1 K a cizí appka ho neodchytí, protože doménu ověřuje
  systém. Model se nemění.
- **Začátek v appce** (A1, *Jezdím pohár*): `openAuthSessionAsync` → `/prihlaska` → návrat.
  Na iOS vrátí ASWebAuthenticationSession odkaz jen volající appce. Na Androidu jde návrat přes
  schéma, a proto kód vázat na tajemství, které appka vyrobila (jako u PKCE, jeden sloupec
  u `NapojeniUctu`). Pro kapitána je to 0 K navíc, návrat proběhne sám.
- **Holý kód v `orlickypohar://napojit?kod=`** (3-ux, 1-ergonomie, 7-psycholog) ne:
  `app/app.json:8` si zaregistruje jakákoliv appka. Pro posádku dnes tutéž cestu používá klíč
  lodi (`orlickypohar://klic?kod=`). Je to slabší, ale klíč otevře jednu loď, ne celý účet.
- Po přihlášení ukáže web i appka **„Přihlášené telefony“** (slovo 4-jazyku) s časem
  a *Odpojit*. Kdo se přihlásil za kapitána, bude tam vidět.

**F — jedno pravidlo u stolu pro tři případy:**
- **Nová loď** (v evidenci není): pořadatel ji podle 5-jachting zapíše a schválí s kategorií,
  kterou navrhl kapitán. Rozhodčí má do rozpravy seznam *nové lodi dnes* a kategorii smí změnit
  (vyšší moc). Po rozpravě už ne. Souhlasím, nic nevratného se nestane.
- **Převzetí** (loď v evidenci je, S4 i S5): u stolu se **nepředává**. Pořadatel loď zapíše
  na dnešní regatu, kormidelníkem je žadatel. Žádost o převzetí ze samoobsluhy čeká na
  rozhodčího a ten ji rozhodne mimo stůl, klidně ještě před rozpravou, s kontaktem dosavadního
  majitele (hlavní závěr bod 4). Řádek u stolu ukáže „převzetí rozhodne rozhodčí“ a k tomu
  tlačítko *Zapsat na dnešní regatu*, ne *Předat* (3-ux bod 5: nabídka podle práv).
- **Bez telefonu:** pořadatel zapíše loď **bez účtu**. Kapitána jako osobu, nikdy párováním
  jménem na osobu s účtem (hlavní závěr bod 14). Účet za něj nezakládá (shoda 3). Doma si ho
  kapitán založí a požádá o převzetí (S4), které podle hlavního závěru smí i pořadatel. Shoda
  s 3-ux. Aby druhé čekání netrvalo, ukáže žádost rozhodčímu „zapsal u stolu {pořadatel}
  {datum}“, takže rozhodčí ví, že člověka už někdo viděl. Papírový kód „majitel“ odmítám.
  Připojovací kód dnes dává jen posádku (`Lode/KodySprava.cs`, `Kody.RoleProNoveho`) a kód
  na vlastnictví by byl papír, který otevře loď komukoliv, kdo ho najde.

## Kde jsme se shodli
Shody 1–9 beru. K 1: QR u vchodu i na stole nechat jen na stojánku pod dozorem a pod ním
napsat adresu textem (kolo 1, bod 7). K 4: souhlasím, je to moje. K 9: souhlasím.
Limit na nárazy doplňuju o denní značku regaty v QR, která ho zvedne jen ten den.

## Nové z cizích posudků
1. **„Otevřít na webu“ z appky přihlášený** (1-ergonomie bod 6). Kdyby se kvůli pohodlí posílal
   klíč appky v adrese na web, skončí v historii prohlížeče trvalý klíč k účtu (nemá lhůtu,
   `Klice/KlicUctu.cs:79`). *Návrh:* buď na webu přihlášení heslem, nebo jednorázový krátký
   předávací kód, který web vymění na serveru. Trvalý klíč do adresy nikdy.
2. **„Ve startovní listině ✓“ na kapitánově telefonu po skenu** (7-psycholog) je zároveň
   pojistka. Kdo ukázal cizí lístek, tomu se ✓ neukáže, ukáže se tomu, čí lístek to byl.
   Doporučuju ji nechat.
3. **Bez signálu** (5-jachting: Wi-Fi v klubovně není jistota). Samoobsluha padá do zálohy
   „zápis bez účtu“, tedy na pravidlo F. Riziko nepřibude, jen se zpomalí stůl.
4. **Plakát a lístek (2-design):** displej, který nezhasne, a QR ≥ 40 mm nejsou riziko, protože
   lístek nic neotevře (A). Platí to ale jen tehdy, když na téže obrazovce nesvítí kód k appce.

## Podmínka
1. **Lístek ani obrazovka *Ukaž u stolu* nikdy nezobrazí kód k přihlášení appky.** Appka se
   přihlašuje jen ověřeným odkazem nebo kódem vázaným na appku, ne holým `orlickypohar://`.
2. **U stolu se loď nepředává.** Převzetí rozhoduje rozhodčí mimo stůl a u stolu se loď jen
   zapíše na dnešní regatu. Nová loď jde do rozpravy jako *nová dnes* a rozhodčí může změnit
   kategorii.
