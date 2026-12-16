using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class VeleniPodlePoradi : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "RazitkaStartu",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RozjizdkaId = table.Column<int>(type: "integer", nullable: false),
                    UzivatelId = table.Column<Guid>(type: "uuid", nullable: false),
                    Druh = table.Column<int>(type: "integer", nullable: false),
                    KdyV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ZapsanoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    StartV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    PredStav = table.Column<int>(type: "integer", nullable: false),
                    PredStartV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    PredOpakovacOd = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    PredKonecV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    PredOpakovanychStartu = table.Column<int>(type: "integer", nullable: false),
                    PredStartOdVelitele = table.Column<bool>(type: "boolean", nullable: false),
                    PrebitoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    PrebilId = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RazitkaStartu", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RazitkaStartu_Rozjizdky_RozjizdkaId",
                        column: x => x.RozjizdkaId,
                        principalTable: "Rozjizdky",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ZnameniTelefonu",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ZavodId = table.Column<int>(type: "integer", nullable: false),
                    UzivatelId = table.Column<Guid>(type: "uuid", nullable: false),
                    PosledniV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    OdmlkaOdV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    NavratV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    NectenoOdV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ZnameniTelefonu", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ZnameniTelefonu_Zavody_ZavodId",
                        column: x => x.ZavodId,
                        principalTable: "Zavody",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RazitkaStartu_RozjizdkaId_ZapsanoV",
                table: "RazitkaStartu",
                columns: new[] { "RozjizdkaId", "ZapsanoV" });

            migrationBuilder.CreateIndex(
                name: "IX_ZnameniTelefonu_ZavodId_UzivatelId",
                table: "ZnameniTelefonu",
                columns: new[] { "ZavodId", "UzivatelId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RazitkaStartu");

            migrationBuilder.DropTable(
                name: "ZnameniTelefonu");
        }
    }
}
