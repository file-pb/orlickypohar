using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class UznaniVysledku : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "LhutaRegatyDuvod",
                table: "Zavody",
                type: "character varying(400)",
                maxLength: 400,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "LhutaRegatyFixovanaDo",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "LhutaRegatyZaklad",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "LhutaRegatyZkracenaDo",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "LhutaRegatyZkratilId",
                table: "Zavody",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "PoradatelUznava",
                table: "Zavody",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int[]>(
                name: "RozjizdkyPriUznani",
                table: "Zavody",
                type: "integer[]",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SnimekUznani",
                table: "Zavody",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "SnimekUznaniV",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "UznalId",
                table: "Zavody",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "VysledkyUznanoV",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "PredbezneVyvesenoV",
                table: "Rozjizdky",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RevizePriVraceni",
                table: "Rozjizdky",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RevizePriVyveseni",
                table: "Rozjizdky",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "HistorieUznani",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ZavodId = table.Column<int>(type: "integer", nullable: false),
                    Udalost = table.Column<int>(type: "integer", nullable: false),
                    Kdy = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    KdoId = table.Column<Guid>(type: "uuid", nullable: true),
                    Duvod = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HistorieUznani", x => x.Id);
                    table.ForeignKey(
                        name: "FK_HistorieUznani_Uzivatele_KdoId",
                        column: x => x.KdoId,
                        principalTable: "Uzivatele",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_HistorieUznani_Zavody_ZavodId",
                        column: x => x.ZavodId,
                        principalTable: "Zavody",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_HistorieUznani_KdoId",
                table: "HistorieUznani",
                column: "KdoId");

            migrationBuilder.CreateIndex(
                name: "IX_HistorieUznani_ZavodId_Kdy",
                table: "HistorieUznani",
                columns: new[] { "ZavodId", "Kdy" });

            // <b>Přechod na snímky</b> (ZAVER, bod 8): uznání a snímek dostane
            // přesně to, kam do téhle chvíle sahalo pořadí poháru — odjeté
            // kolo poháru (`PoradiEndpoints`). Snímek nese publikované platné
            // rozjížďky, tedy přesně řádky, ze kterých pořadí počítalo, takže
            // čísla vyjdou stejně z principu. Zveřejnění regaty se nežádá:
            // pořadí ho čte živě, a nezveřejněná regata se po zveřejnění
            // započítá stejně, jako by se započítala dřív.
            //
            // Regata bez publikovaných výsledků dostane prázdný snímek: do
            // pořadí patřila (lodím dávala DNC) a patřit má dál.
            //
            // Tvar je `SnimekUznani` v kamelích jménech System.Text.Json;
            // čas jako UTC s „Z", naměřený čas v celých sekundách — interval
            // by u 24hodinovky vyšel jako „1 day 02:00:00".
            migrationBuilder.Sql(ZaplnSnimky());
        }

        /// <summary>
        /// SQL přechodu na snímky. Vydává se i pro test, který ho pustí nad
        /// jednou regatou a porovná pořadí poháru se snímkem z aplikace —
        /// <paramref name="zavodId"/> omezí zápis na ni, migrace ho nepředává.
        /// </summary>
        public static string ZaplnSnimky(int? zavodId = null)
        {
            var kde = zavodId is { } id ? $"AND z.\"Id\" = {id}" : "";
            return $$"""
                UPDATE "Zavody" AS z
                SET "VysledkyUznanoV" = now(),
                    "SnimekUznaniV" = now(),
                    "RozjizdkyPriUznani" = COALESCE(
                        (SELECT array_agg(r."Id" ORDER BY r."Id") FROM "Rozjizdky" r WHERE r."ZavodId" = z."Id"),
                        '{}'),
                    "SnimekUznani" = jsonb_build_object(
                        'verze', 1,
                        'rozjizdky', COALESCE((
                            SELECT jsonb_agg(jsonb_build_object(
                                'cislo', r."Cislo",
                                'doSerie', r."DoSerie",
                                'startV', CASE WHEN r."StartV" IS NULL THEN NULL
                                    ELSE to_char(r."StartV" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') END,
                                'revize', r."Revize",
                                'vysledky', COALESCE((
                                    SELECT jsonb_agg(jsonb_build_object(
                                        'ucastId', v."UcastId",
                                        'poradiVCili', v."PoradiVCili",
                                        'kod', v."Kod",
                                        'dojezdV', CASE WHEN v."DojezdV" IS NULL THEN NULL
                                            ELSE to_char(v."DojezdV" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') END,
                                        'casSekundy', CASE WHEN v."NamerenyCas" IS NULL THEN NULL
                                            ELSE floor(extract(epoch FROM v."NamerenyCas"))::int END
                                    ) ORDER BY v."Id")
                                    FROM "Vysledky" v WHERE v."RozjizdkaId" = r."Id"), '[]'::jsonb)
                            ) ORDER BY r."Cislo")
                            FROM "Rozjizdky" r
                            WHERE r."ZavodId" = z."Id" AND r."Publikovano" AND r."StavVysledku" <> 5
                        ), '[]'::jsonb))
                WHERE z."Stav" = 2 AND z."Druh" = 0 {{kde}};

                INSERT INTO "HistorieUznani" ("ZavodId", "Udalost", "Kdy", "KdoId", "Duvod")
                SELECT z."Id", 4, z."VysledkyUznanoV", NULL,
                       'Převzato při zavedení uznání: regata se do té doby počítala do poháru.'
                FROM "Zavody" z
                WHERE z."VysledkyUznanoV" IS NOT NULL {{kde}};
                """;
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "HistorieUznani");

            migrationBuilder.DropColumn(
                name: "LhutaRegatyDuvod",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "LhutaRegatyFixovanaDo",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "LhutaRegatyZaklad",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "LhutaRegatyZkracenaDo",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "LhutaRegatyZkratilId",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "PoradatelUznava",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "RozjizdkyPriUznani",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "SnimekUznani",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "SnimekUznaniV",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "UznalId",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "VysledkyUznanoV",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "PredbezneVyvesenoV",
                table: "Rozjizdky");

            migrationBuilder.DropColumn(
                name: "RevizePriVraceni",
                table: "Rozjizdky");

            migrationBuilder.DropColumn(
                name: "RevizePriVyveseni",
                table: "Rozjizdky");
        }
    }
}
