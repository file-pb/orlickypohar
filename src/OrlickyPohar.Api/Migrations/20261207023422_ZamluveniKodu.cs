using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class ZamluveniKodu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "StropUctu",
                table: "PripojovaciKody",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "ZamluveniKodu",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    KodId = table.Column<int>(type: "integer", nullable: false),
                    Otisk = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Vzniklo = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    PlatiDo = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UplatnenoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    UzivatelId = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ZamluveniKodu", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ZamluveniKodu_PripojovaciKody_KodId",
                        column: x => x.KodId,
                        principalTable: "PripojovaciKody",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ZamluveniKodu_KodId",
                table: "ZamluveniKodu",
                column: "KodId");

            migrationBuilder.CreateIndex(
                name: "IX_ZamluveniKodu_Otisk",
                table: "ZamluveniKodu",
                column: "Otisk",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ZamluveniKodu");

            migrationBuilder.DropColumn(
                name: "StropUctu",
                table: "PripojovaciKody");
        }
    }
}
