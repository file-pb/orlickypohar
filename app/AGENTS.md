# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

# Nativní otisk

Aktualizace po síti dojde jen do appky se stejným nativním otiskem
(`runtimeVersion: fingerprint`). Posun = nový balíček do obchodu a ruční
instalace u každého, kdo má APK z webu.

**Posouvá ho:** nativní kód závislostí (`node_modules/*/android|ios`, tedy
změna v `package-lock.json`), `app.json` a soubory, na které odkazuje (ikony,
splash, `google-services.json`), a `modules/*/android|ios`. **Neposouvá:**
JavaScript v `src/`, skripty v `package.json`, `eas.json` ani `.gitignore` —
to určuje `fingerprint.config.js` (od balíčku 19).

**Pravidlo:** posun jen vědomě, přes `scripts/otisk.sh --zapis` v témže
commitu — přepíše `otisk.json` a diff ukáže, který zdroj se pohnul. Bez
toho spadne úloha `otisk` v CI a nevyjde aktualizace ani balíček do Play.
`scripts/otisk.sh` bez přepínače jen porovná.
