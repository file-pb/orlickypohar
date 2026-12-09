using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class KlicNaRegatu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ZavodId",
                table: "Pozvanky",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "PlatiDo",
                table: "Klice",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "PlatiOd",
                table: "Klice",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ZavodId",
                table: "Klice",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Pozvanky_ZavodId",
                table: "Pozvanky",
                column: "ZavodId");

            migrationBuilder.CreateIndex(
                name: "IX_Klice_ZavodId",
                table: "Klice",
                column: "ZavodId");

            migrationBuilder.AddForeignKey(
                name: "FK_Klice_Zavody_ZavodId",
                table: "Klice",
                column: "ZavodId",
                principalTable: "Zavody",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Pozvanky_Zavody_ZavodId",
                table: "Pozvanky",
                column: "ZavodId",
                principalTable: "Zavody",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Klice_Zavody_ZavodId",
                table: "Klice");

            migrationBuilder.DropForeignKey(
                name: "FK_Pozvanky_Zavody_ZavodId",
                table: "Pozvanky");

            migrationBuilder.DropIndex(
                name: "IX_Pozvanky_ZavodId",
                table: "Pozvanky");

            migrationBuilder.DropIndex(
                name: "IX_Klice_ZavodId",
                table: "Klice");

            migrationBuilder.DropColumn(
                name: "ZavodId",
                table: "Pozvanky");

            migrationBuilder.DropColumn(
                name: "PlatiDo",
                table: "Klice");

            migrationBuilder.DropColumn(
                name: "PlatiOd",
                table: "Klice");

            migrationBuilder.DropColumn(
                name: "ZavodId",
                table: "Klice");
        }
    }
}
