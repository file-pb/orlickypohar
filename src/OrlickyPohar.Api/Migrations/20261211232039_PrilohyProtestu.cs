using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class PrilohyProtestu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PrilohyProtestu",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    PodaniId = table.Column<int>(type: "integer", nullable: false),
                    Druh = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    Typ = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    Klic = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    KlicNahledu = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    Velikost = table.Column<long>(type: "bigint", nullable: false),
                    Sekund = table.Column<int>(type: "integer", nullable: true),
                    ZalozenoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    NahranoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    PridalKlicId = table.Column<int>(type: "integer", nullable: true),
                    PridalUcetId = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PrilohyProtestu", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PrilohyProtestu_Klice_PridalKlicId",
                        column: x => x.PridalKlicId,
                        principalTable: "Klice",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_PrilohyProtestu_PodaniProtestu_PodaniId",
                        column: x => x.PodaniId,
                        principalTable: "PodaniProtestu",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PrilohyProtestu_PodaniId_NahranoV",
                table: "PrilohyProtestu",
                columns: new[] { "PodaniId", "NahranoV" });

            migrationBuilder.CreateIndex(
                name: "IX_PrilohyProtestu_PridalKlicId",
                table: "PrilohyProtestu",
                column: "PridalKlicId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PrilohyProtestu");
        }
    }
}
