using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class ZpravaKapitanovi : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "UzivatelId",
                table: "Zarizeni",
                type: "uuid",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Odber",
                table: "Odeslani",
                type: "character varying(254)",
                maxLength: 254,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(120)",
                oldMaxLength: 120);

            migrationBuilder.CreateIndex(
                name: "IX_Zarizeni_UzivatelId",
                table: "Zarizeni",
                column: "UzivatelId");

            migrationBuilder.AddForeignKey(
                name: "FK_Zarizeni_Uzivatele_UzivatelId",
                table: "Zarizeni",
                column: "UzivatelId",
                principalTable: "Uzivatele",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Zarizeni_Uzivatele_UzivatelId",
                table: "Zarizeni");

            migrationBuilder.DropIndex(
                name: "IX_Zarizeni_UzivatelId",
                table: "Zarizeni");

            migrationBuilder.DropColumn(
                name: "UzivatelId",
                table: "Zarizeni");

            migrationBuilder.AlterColumn<string>(
                name: "Odber",
                table: "Odeslani",
                type: "character varying(120)",
                maxLength: 120,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(254)",
                oldMaxLength: 254);
        }
    }
}
