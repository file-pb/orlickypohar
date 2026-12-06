import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Samostatný výstup: image obsahuje jen server a to, co skutečně používá,
  // ne celé node_modules. Rozdíl je stovky megabajtů na každém nasazení.
  output: "standalone",
  // Serverová akce bere ve výchozím stavu 1 MB. Fotka z telefonu má 3 až
  // 8 MB a API pustí 15 — tady je stejná hranice s rezervou na formulář.
  experimental: {
    serverActions: { bodySizeLimit: "16mb" },
  },
  // Přihláška do poháru měla adresu „registrace“ (konzilium vstup kapitána,
  // ZAVER bod 2): stará adresa i odkazy z výzev vedou dál. 308 zachová POST,
  // kdyby někdo měl otevřený starý formulář. `/registrace/overeni` (odkaz
  // z e-mailu) zůstává, přesměrovává se jen samotné `/registrace`.
  async redirects() {
    return [
      { source: "/registrace", destination: "/prihlaska", permanent: true },
      { source: "/serie/:slug/registrace", destination: "/serie/:slug/prihlaska", permanent: true },
      {
        source: "/serie/:slug/registrace/:cesta*",
        destination: "/serie/:slug/prihlaska/:cesta*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
