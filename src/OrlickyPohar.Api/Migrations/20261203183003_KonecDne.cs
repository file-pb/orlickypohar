using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class KonecDne : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "KonecDneDuvod",
                table: "Zavody",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "KonecDneKdoId",
                table: "Zavody",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "KonecDneOknoId",
                table: "Zavody",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "KonecDnePuvodniKonecOkna",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "KonecDneRegataKonci",
                table: "Zavody",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "KonecDneV",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int[]>(
                name: "KonecDneVyrazene",
                table: "Zavody",
                type: "integer[]",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "UzavrenoKoncemDneV",
                table: "Zavody",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "KonecDneDuvod",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "KonecDneKdoId",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "KonecDneOknoId",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "KonecDnePuvodniKonecOkna",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "KonecDneRegataKonci",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "KonecDneV",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "KonecDneVyrazene",
                table: "Zavody");

            migrationBuilder.DropColumn(
                name: "UzavrenoKoncemDneV",
                table: "Zavody");
        }
    }
}
