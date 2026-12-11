using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class PodaniProtestu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PodaniProtestu",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RozjizdkaId = table.Column<int>(type: "integer", nullable: false),
                    ProtestujiciPrihlaskaId = table.Column<int>(type: "integer", nullable: false),
                    ProtiPrihlaskam = table.Column<int[]>(type: "integer[]", nullable: false),
                    Popis = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    PodanoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    PodalKlicId = table.Column<int>(type: "integer", nullable: true),
                    PodalUcetId = table.Column<Guid>(type: "uuid", nullable: true),
                    StazenoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PodaniProtestu", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PodaniProtestu_Klice_PodalKlicId",
                        column: x => x.PodalKlicId,
                        principalTable: "Klice",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_PodaniProtestu_Prihlasky_ProtestujiciPrihlaskaId",
                        column: x => x.ProtestujiciPrihlaskaId,
                        principalTable: "Prihlasky",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PodaniProtestu_Rozjizdky_RozjizdkaId",
                        column: x => x.RozjizdkaId,
                        principalTable: "Rozjizdky",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PodaniProtestu_PodalKlicId",
                table: "PodaniProtestu",
                column: "PodalKlicId");

            migrationBuilder.CreateIndex(
                name: "IX_PodaniProtestu_ProtestujiciPrihlaskaId",
                table: "PodaniProtestu",
                column: "ProtestujiciPrihlaskaId");

            migrationBuilder.CreateIndex(
                name: "IX_PodaniProtestu_RozjizdkaId_PodanoV",
                table: "PodaniProtestu",
                columns: new[] { "RozjizdkaId", "PodanoV" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PodaniProtestu");
        }
    }
}
