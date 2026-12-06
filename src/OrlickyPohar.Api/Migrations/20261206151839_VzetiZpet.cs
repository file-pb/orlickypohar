using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class VzetiZpet : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "VzalZpetId",
                table: "TrestyZaJizdy",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "VzatoZpetV",
                table: "TrestyZaJizdy",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "UkonyPredcasnehoStartu",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RozjizdkaId = table.Column<int>(type: "integer", nullable: false),
                    PrihlaskaId = table.Column<int>(type: "integer", nullable: false),
                    Druh = table.Column<int>(type: "integer", nullable: false),
                    KdyV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ZapsanoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ZapsalId = table.Column<Guid>(type: "uuid", nullable: false),
                    VzatoZpetV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    VzalZpetId = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UkonyPredcasnehoStartu", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UkonyPredcasnehoStartu_Prihlasky_PrihlaskaId",
                        column: x => x.PrihlaskaId,
                        principalTable: "Prihlasky",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UkonyPredcasnehoStartu_Rozjizdky_RozjizdkaId",
                        column: x => x.RozjizdkaId,
                        principalTable: "Rozjizdky",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UkonyPredcasnehoStartu_Uzivatele_VzalZpetId",
                        column: x => x.VzalZpetId,
                        principalTable: "Uzivatele",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UkonyPredcasnehoStartu_Uzivatele_ZapsalId",
                        column: x => x.ZapsalId,
                        principalTable: "Uzivatele",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_TrestyZaJizdy_VzalZpetId",
                table: "TrestyZaJizdy",
                column: "VzalZpetId");

            migrationBuilder.CreateIndex(
                name: "IX_UkonyPredcasnehoStartu_PrihlaskaId",
                table: "UkonyPredcasnehoStartu",
                column: "PrihlaskaId");

            migrationBuilder.CreateIndex(
                name: "IX_UkonyPredcasnehoStartu_RozjizdkaId_PrihlaskaId_KdyV",
                table: "UkonyPredcasnehoStartu",
                columns: new[] { "RozjizdkaId", "PrihlaskaId", "KdyV" });

            migrationBuilder.CreateIndex(
                name: "IX_UkonyPredcasnehoStartu_VzalZpetId",
                table: "UkonyPredcasnehoStartu",
                column: "VzalZpetId");

            migrationBuilder.CreateIndex(
                name: "IX_UkonyPredcasnehoStartu_ZapsalId",
                table: "UkonyPredcasnehoStartu",
                column: "ZapsalId");

            migrationBuilder.AddForeignKey(
                name: "FK_TrestyZaJizdy_Uzivatele_VzalZpetId",
                table: "TrestyZaJizdy",
                column: "VzalZpetId",
                principalTable: "Uzivatele",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_TrestyZaJizdy_Uzivatele_VzalZpetId",
                table: "TrestyZaJizdy");

            migrationBuilder.DropTable(
                name: "UkonyPredcasnehoStartu");

            migrationBuilder.DropIndex(
                name: "IX_TrestyZaJizdy_VzalZpetId",
                table: "TrestyZaJizdy");

            migrationBuilder.DropColumn(
                name: "VzalZpetId",
                table: "TrestyZaJizdy");

            migrationBuilder.DropColumn(
                name: "VzatoZpetV",
                table: "TrestyZaJizdy");
        }
    }
}
