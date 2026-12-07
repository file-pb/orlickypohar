using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class LimityVstupu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PokusyOVstup",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Druh = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    Klic = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Cas = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PokusyOVstup", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PokusyOVstup_Cas",
                table: "PokusyOVstup",
                column: "Cas");

            migrationBuilder.CreateIndex(
                name: "IX_PokusyOVstup_Druh_Klic_Cas",
                table: "PokusyOVstup",
                columns: new[] { "Druh", "Klic", "Cas" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PokusyOVstup");
        }
    }
}
