using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class VzetiVykonaniZpet : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "VykonaniVzalZpetId",
                table: "TrestyZaJizdy",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "VykonaniVzatoZpetV",
                table: "TrestyZaJizdy",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "VzateVykonaniV",
                table: "TrestyZaJizdy",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_TrestyZaJizdy_VykonaniVzalZpetId",
                table: "TrestyZaJizdy",
                column: "VykonaniVzalZpetId");

            migrationBuilder.AddForeignKey(
                name: "FK_TrestyZaJizdy_Uzivatele_VykonaniVzalZpetId",
                table: "TrestyZaJizdy",
                column: "VykonaniVzalZpetId",
                principalTable: "Uzivatele",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_TrestyZaJizdy_Uzivatele_VykonaniVzalZpetId",
                table: "TrestyZaJizdy");

            migrationBuilder.DropIndex(
                name: "IX_TrestyZaJizdy_VykonaniVzalZpetId",
                table: "TrestyZaJizdy");

            migrationBuilder.DropColumn(
                name: "VykonaniVzalZpetId",
                table: "TrestyZaJizdy");

            migrationBuilder.DropColumn(
                name: "VykonaniVzatoZpetV",
                table: "TrestyZaJizdy");

            migrationBuilder.DropColumn(
                name: "VzateVykonaniV",
                table: "TrestyZaJizdy");
        }
    }
}
