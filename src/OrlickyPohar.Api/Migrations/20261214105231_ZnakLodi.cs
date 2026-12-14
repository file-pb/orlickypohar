using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class ZnakLodi : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PoznavaciZnak",
                table: "Lode",
                type: "character varying(60)",
                maxLength: 60,
                nullable: true);

            // PL15, rozšiř a stáhni, krok 1: loď dostane znak z poslední
            // účasti, kde ho rozhodčí zapsal. Do té doby žil jen u účasti.
            migrationBuilder.Sql("""
                UPDATE "Lode" AS l
                SET "PoznavaciZnak" = z."PoznavaciZnak"
                FROM (
                    SELECT DISTINCT ON (p."LodId") p."LodId", u."PoznavaciZnak"
                    FROM "Ucasti" AS u
                    JOIN "Prihlasky" AS p ON p."Id" = u."PrihlaskaId"
                    WHERE u."PoznavaciZnak" IS NOT NULL AND btrim(u."PoznavaciZnak") <> ''
                    ORDER BY p."LodId", u."Id" DESC
                ) AS z
                WHERE l."Id" = z."LodId" AND l."PoznavaciZnak" IS NULL;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PoznavaciZnak",
                table: "Lode");
        }
    }
}
