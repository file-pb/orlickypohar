using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class PredaniLodi : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PredchoziMajitelId",
                table: "Naroky",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "VracenoV",
                table: "Naroky",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "VratilId",
                table: "Naroky",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Naroky_PredchoziMajitelId",
                table: "Naroky",
                column: "PredchoziMajitelId");

            migrationBuilder.AddForeignKey(
                name: "FK_Naroky_Osoby_PredchoziMajitelId",
                table: "Naroky",
                column: "PredchoziMajitelId",
                principalTable: "Osoby",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Naroky_Osoby_PredchoziMajitelId",
                table: "Naroky");

            migrationBuilder.DropIndex(
                name: "IX_Naroky_PredchoziMajitelId",
                table: "Naroky");

            migrationBuilder.DropColumn(
                name: "PredchoziMajitelId",
                table: "Naroky");

            migrationBuilder.DropColumn(
                name: "VracenoV",
                table: "Naroky");

            migrationBuilder.DropColumn(
                name: "VratilId",
                table: "Naroky");
        }
    }
}
