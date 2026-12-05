using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class NavratyAppky : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "NavratyAppky",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Platforma = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    Kanal = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Otisk = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    NavratV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    ZapsanoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    VidenoV = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NavratyAppky", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_NavratyAppky_Platforma_Kanal_Otisk_NavratV",
                table: "NavratyAppky",
                columns: new[] { "Platforma", "Kanal", "Otisk", "NavratV" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "NavratyAppky");
        }
    }
}
