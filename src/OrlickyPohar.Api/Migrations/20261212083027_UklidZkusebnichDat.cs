using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <summary>
    /// <b>Úklid zkušebních dat z produkce před lednovou výzvou</b>
    /// (konzilium vstup-navstevnika, ZAVER: „Zkušební data na produkci se
    /// smažou"; soupis odsouhlasil Filip 12. 12. 2026 záznam po záznamu).
    ///
    /// <para>V ročníku <c>2027</c>: přihlášky lodí „ZKOUŠKA — smazat"
    /// a „test3" i s účastmi, lodě samy a jejich majitelé, pokud je nic
    /// jiného nedrží. Na Jarním větru vymyšlený průběh z října 2026 —
    /// rozjížďky (s nimi výsledky, úkony, protesty, tresty a zápisy), okna,
    /// historie uznání a stopy konce dne — a stažení zkušební směrnice
    /// (záznam zůstává, soubor jde do fronty mazání úložiště).</para>
    ///
    /// <para><b>Loď Relax zůstává</b> i s přihláškou a účastí, přijde jen
    /// o výsledky smazaných rozjížděk. Tratě, boje, zprávy regaty a trasy
    /// se nemažou — v soupisu nebyly.</para>
    ///
    /// <para>Datová migrace, ne ruční SQL přes SSH (AGENTS, pravidlo 4).
    /// Na databázi bez toho ročníku neudělá nic, proto je neškodná v testech
    /// i při obnově ze zálohy. Text je v <see cref="Prikaz"/>, aby ho
    /// integrační test pustil nad vlastním ročníkem.</para>
    /// </summary>
    public partial class UklidZkusebnichDat : Migration
    {
        public const string Serie = "2027";
        public const string Zavod = "jarni-vitr";

        public static string Prikaz(string serie) => """
            DO $uklid$
            DECLARE
                z int;
                rr int[];
                pp int[];
                ll int[];
                uu int[];
                oo int[];
            BEGIN
                SELECT zv."Id" INTO z FROM "Zavody" zv
                    JOIN "Serie" s ON s."Id" = zv."SerieId"
                    WHERE s."Slug" = '@serie' AND zv."Slug" = '@zavod';

                SELECT coalesce(array_agg(p."Id"), ARRAY[]::int[]), coalesce(array_agg(p."LodId"), ARRAY[]::int[])
                    INTO pp, ll
                    FROM "Prihlasky" p
                    JOIN "Lode" l ON l."Id" = p."LodId"
                    JOIN "Serie" s ON s."Id" = p."SerieId"
                    WHERE s."Slug" = '@serie'
                      AND (l."Nazev" = 'test3' OR l."Nazev" LIKE 'ZKOUŠKA%smazat');

                SELECT coalesce(array_agg("Id"), ARRAY[]::int[]) INTO rr FROM "Rozjizdky" WHERE "ZavodId" = z;
                SELECT coalesce(array_agg("Id"), ARRAY[]::int[]) INTO uu FROM "Ucasti" WHERE "PrihlaskaId" = ANY(pp);
                SELECT coalesce(array_agg(DISTINCT "MajitelId"), ARRAY[]::int[]) INTO oo FROM "Lode" WHERE "Id" = ANY(ll);

                DELETE FROM "OkolnostiRozhodnuti" WHERE "RozjizdkaId" = ANY(rr) OR "PrihlaskaId" = ANY(pp);
                DELETE FROM "Rozjizdky" WHERE "Id" = ANY(rr);
                DELETE FROM "TrestyZaJizdy" WHERE "UcastId" = ANY(uu);
                DELETE FROM "UkonyPredcasnehoStartu" WHERE "PrihlaskaId" = ANY(pp);
                DELETE FROM "Ucasti" WHERE "Id" = ANY(uu);
                DELETE FROM "Prihlasky" WHERE "Id" = ANY(pp);
                DELETE FROM "Lode" l WHERE l."Id" = ANY(ll)
                    AND NOT EXISTS (SELECT 1 FROM "Prihlasky" p WHERE p."LodId" = l."Id");
                DELETE FROM "Osoby" o WHERE o."Id" = ANY(oo)
                    AND NOT EXISTS (SELECT 1 FROM "Lode" l WHERE l."MajitelId" = o."Id")
                    AND NOT EXISTS (SELECT 1 FROM "Ucasti" u WHERE u."KormidelnikId" = o."Id");

                IF z IS NULL THEN RETURN; END IF;

                DELETE FROM "Okna" WHERE "ZavodId" = z;
                DELETE FROM "HistorieUznani" WHERE "ZavodId" = z;
                UPDATE "Zavody" SET
                    "KonecDneV" = NULL, "KonecDneKdoId" = NULL, "KonecDneDuvod" = NULL,
                    "KonecDneRegataKonci" = false, "KonecDneOknoId" = NULL,
                    "KonecDnePuvodniKonecOkna" = NULL, "KonecDneVyrazene" = NULL,
                    "UzavrenoKoncemDneV" = NULL, "UzavrenoAutomatemV" = NULL,
                    "VracenoMeziVypsaneV" = NULL,
                    "VysledkyUznanoV" = NULL, "UznalId" = NULL, "PoznamkaUznani" = NULL,
                    "SnimekUznani" = NULL, "SnimekUznaniV" = NULL, "RozjizdkyPriUznani" = NULL,
                    "LhutaRegatyZkracenaDo" = NULL, "LhutaRegatyZaklad" = NULL,
                    "LhutaRegatyZkratilId" = NULL, "LhutaRegatyDuvod" = NULL,
                    "LhutaRegatyFixovanaDo" = NULL
                    WHERE "Id" = z;

                WITH stazene AS (
                    UPDATE "Smernice" SET "StazenoV" = now(),
                        "DuvodStazeni" = 'Zkušební soubor, úklid produkce 12. 12. 2026.'
                    WHERE "ZavodId" = z AND "StazenoV" IS NULL
                    RETURNING "Id")
                INSERT INTO "SouboryKeSmazani" ("Klic", "PridanoV", "Pokusu")
                    SELECT 'smernice/' || replace("Id"::text, '-', '') || '.pdf', now(), 0 FROM stazene;
            END
            $uklid$;
            """.Replace("@serie", serie).Replace("@zavod", Zavod);

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(Prikaz(Serie));
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Smazané se nevrací — návrat by vyžadoval zálohu, ne migraci.
        }
    }
}
