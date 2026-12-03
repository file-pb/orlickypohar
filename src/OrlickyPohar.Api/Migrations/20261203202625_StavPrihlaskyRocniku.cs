using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class StavPrihlaskyRocniku : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Stav",
                table: "Prihlasky",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "ZmenyPrihlasek",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PrihlaskaId = table.Column<int>(type: "integer", nullable: false),
                    Ze = table.Column<int>(type: "integer", nullable: true),
                    Na = table.Column<int>(type: "integer", nullable: false),
                    Kdy = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UzivatelId = table.Column<Guid>(type: "uuid", nullable: true),
                    Rozhodci = table.Column<bool>(type: "boolean", nullable: false),
                    Duvod = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ZmenyPrihlasek", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ZmenyPrihlasek_Prihlasky_PrihlaskaId",
                        column: x => x.PrihlaskaId,
                        principalTable: "Prihlasky",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ZmenyPrihlasek_Uzivatele_UzivatelId",
                        column: x => x.UzivatelId,
                        principalTable: "Uzivatele",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ZmenyPrihlasek_PrihlaskaId",
                table: "ZmenyPrihlasek",
                column: "PrihlaskaId");

            migrationBuilder.CreateIndex(
                name: "IX_ZmenyPrihlasek_UzivatelId",
                table: "ZmenyPrihlasek",
                column: "UzivatelId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ZmenyPrihlasek");

            migrationBuilder.DropColumn(
                name: "Stav",
                table: "Prihlasky");
        }
    }
}
