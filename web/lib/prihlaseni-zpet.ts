/**
 * Odkaz na přihlášení, který vrátí tam, kde člověk byl (revize webu, 3-ux:
 * vypršelé sezení vracelo na úvod a člověk hledal stránku znovu).
 * `/prihlaseni` bere z `?kam=` jen cestu na tomhle webu.
 */
export const prihlaseniZpet = (kam: string) => `/prihlaseni?kam=${encodeURIComponent(kam)}`;
