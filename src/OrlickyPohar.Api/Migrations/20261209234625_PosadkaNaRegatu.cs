using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class PosadkaNaRegatu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PocetOsob",
                table: "Ucasti",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DrzitelUcetId",
                table: "Klice",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ClenovePosadky",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UcastId = table.Column<int>(type: "integer", nullable: false),
                    Jmeno = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    UzivatelId = table.Column<Guid>(type: "uuid", nullable: true),
                    Puvod = table.Column<int>(type: "integer", nullable: false),
                    ZapsanoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ZapsalId = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ClenovePosadky", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ClenovePosadky_Ucasti_UcastId",
                        column: x => x.UcastId,
                        principalTable: "Ucasti",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ClenovePosadky_UcastId_UzivatelId",
                table: "ClenovePosadky",
                columns: new[] { "UcastId", "UzivatelId" },
                unique: true,
                filter: "\"UzivatelId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_ClenovePosadky_UzivatelId",
                table: "ClenovePosadky",
                column: "UzivatelId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ClenovePosadky");

            migrationBuilder.DropColumn(
                name: "PocetOsob",
                table: "Ucasti");

            migrationBuilder.DropColumn(
                name: "DrzitelUcetId",
                table: "Klice");
        }
    }
}
