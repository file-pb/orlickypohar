using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class KlicFronty : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "Klic",
                table: "UkonyPredcasnehoStartu",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "Klic",
                table: "TrestyZaJizdy",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_UkonyPredcasnehoStartu_Klic",
                table: "UkonyPredcasnehoStartu",
                column: "Klic",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_TrestyZaJizdy_Klic",
                table: "TrestyZaJizdy",
                column: "Klic",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_UkonyPredcasnehoStartu_Klic",
                table: "UkonyPredcasnehoStartu");

            migrationBuilder.DropIndex(
                name: "IX_TrestyZaJizdy_Klic",
                table: "TrestyZaJizdy");

            migrationBuilder.DropColumn(
                name: "Klic",
                table: "UkonyPredcasnehoStartu");

            migrationBuilder.DropColumn(
                name: "Klic",
                table: "TrestyZaJizdy");
        }
    }
}
