using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class HlidaniDeste : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "HlidaniDeste",
                columns: table => new
                {
                    ZavodId = table.Column<int>(type: "integer", nullable: false),
                    UpozornenoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    SuchoOdV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HlidaniDeste", x => x.ZavodId);
                    table.ForeignKey(
                        name: "FK_HlidaniDeste_Zavody_ZavodId",
                        column: x => x.ZavodId,
                        principalTable: "Zavody",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "HlidaniDeste");
        }
    }
}
