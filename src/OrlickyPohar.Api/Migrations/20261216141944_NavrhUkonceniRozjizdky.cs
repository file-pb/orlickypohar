using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class NavrhUkonceniRozjizdky : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "UkonceniNavrhlId",
                table: "Rozjizdky",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "UkonceniNavrzenoV",
                table: "Rozjizdky",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "UkonceniZatimNeId",
                table: "Rozjizdky",
                type: "uuid",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "UkonceniNavrhlId",
                table: "Rozjizdky");

            migrationBuilder.DropColumn(
                name: "UkonceniNavrzenoV",
                table: "Rozjizdky");

            migrationBuilder.DropColumn(
                name: "UkonceniZatimNeId",
                table: "Rozjizdky");
        }
    }
}
