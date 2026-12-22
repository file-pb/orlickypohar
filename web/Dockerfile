# Web se staví ve dvou krocích: v prvním se instaluje a sestavuje,
# ve druhém zůstane jen to, co běží.

# Základní obraz z našeho zrcadla v GHCR, ne přímo z Docker Hubu:
# anonymní stahování z Hubu má limit na IP runneru a ta je sdílená, takže
# ho vyčerpá kdokoliv jiný (9. 10. 2026 nám tím spadl build i integrace).
# Zrcadlo plní `.github/workflows/zrcadlo.yml`, kde je i cena toho řešení.
ARG ZRCADLO=ghcr.io/file-pb/orlickypohar/zrcadlo
# Datovaná značka ve zrcadle, ne pohyblivá. Pohyblivá by znamenala, že
# měsíční přesyn tiše změní základ: tentýž commit by se před ním a po něm
# postavil z jiného obrazu. Datum přepisuje přesyn sám — ohlásí
# `::notice::`, které soubory se mají změnit (platform/docs/KVOTY.md, K7).
ARG ZRCADLO_ZNACKA=2026-12
FROM ${ZRCADLO}/node:22-alpine-${ZRCADLO_ZNACKA} AS build
WORKDIR /src

# Závislosti zvlášť, aby se vrstva nepřestavovala při každé změně kódu.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM ${ZRCADLO}/node:22-alpine-${ZRCADLO_ZNACKA} AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV HOSTNAME=0.0.0.0
# Z jakého commitu je tahle image — viz Dockerfile API.
ARG VERZE=neznama
ENV VERZE=$VERZE

# Ne jako root. Kontrakt platformy to nevyžaduje, ale je to zadarmo.
# Opravy OS balíčků, které základní obraz ještě nemá. Výrobci obrazů zaostávají
# za distribucí o dny až týdny: 22. 12. 2026 měly všechny naše alpine image
# busybox r31 se třemi HIGH, oprava r35 už byla v Alpine (sken V2,
# platform/docs/BEZPECNOST-DOHLED.md). `ARG VERZE` je tu kvůli cache: bez něj
# by buildx vzal vrstvu z minulého buildu a upgrade by se nepustil.
ARG VERZE=neznama
# npm a yarn za běhu nepotřebujeme (`node server.js`), a přitom nesly 36 ze
# 39 nálezů skenu — tar, cross-spawn, pacote a spol. z npm uvnitř obrazu.
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg
RUN addgroup -g 1001 web && adduser -u 1001 -G web -D web

COPY --from=build --chown=web:web /src/.next/standalone ./
COPY --from=build --chown=web:web /src/.next/static ./.next/static
# Statické soubory (fotka na úvodní stránce, značka). Dřív tu tenhle řádek
# nebyl, protože web žádné neměl — a když přibyly, byly na produkci 404,
# zatímco lokálně fungovaly. Vývojový server servíruje public/ přímo
# z disku, kdežto v image je jen to, co se zkopíruje.
COPY --from=build --chown=web:web /src/public ./public

USER web
EXPOSE 8080

# Kontrakt platformy chce /health. Next ho sám nemá, takže ho obslouží
# stránka — a to zároveň ověřuje, že server umí renderovat, ne jen naslouchat.
HEALTHCHECK --interval=15s --timeout=3s --start-period=15s \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1

CMD ["node", "server.js"]
