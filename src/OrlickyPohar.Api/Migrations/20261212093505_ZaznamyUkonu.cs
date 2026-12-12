using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class ZaznamyUkonu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ZaznamyUkonu",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Kdy = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    KdoId = table.Column<Guid>(type: "uuid", nullable: true),
                    Predmet = table.Column<int>(type: "integer", nullable: false),
                    PredmetId = table.Column<int>(type: "integer", nullable: true),
                    Co = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    Ze = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    Na = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    Poznamka = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ZaznamyUkonu", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ZaznamyUkonu_Uzivatele_KdoId",
                        column: x => x.KdoId,
                        principalTable: "Uzivatele",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ZaznamyUkonu_KdoId",
                table: "ZaznamyUkonu",
                column: "KdoId");

            migrationBuilder.CreateIndex(
                name: "IX_ZaznamyUkonu_Predmet_PredmetId_Kdy",
                table: "ZaznamyUkonu",
                columns: new[] { "Predmet", "PredmetId", "Kdy" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ZaznamyUkonu");
        }
    }
}
