using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class KlicKormidelnika : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Kormidelnik",
                table: "Pozvanky",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "VydalKlicId",
                table: "Pozvanky",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "Kormidelnik",
                table: "Klice",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "VydalKlicId",
                table: "Klice",
                type: "integer",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Kormidelnik",
                table: "Pozvanky");

            migrationBuilder.DropColumn(
                name: "VydalKlicId",
                table: "Pozvanky");

            migrationBuilder.DropColumn(
                name: "Kormidelnik",
                table: "Klice");

            migrationBuilder.DropColumn(
                name: "VydalKlicId",
                table: "Klice");
        }
    }
}
