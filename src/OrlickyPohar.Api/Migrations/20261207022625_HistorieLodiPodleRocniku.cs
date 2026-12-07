using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class HistorieLodiPodleRocniku : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CisloPlachty",
                table: "Prihlasky",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MajitelJmeno",
                table: "Prihlasky",
                type: "character varying(161)",
                maxLength: 161,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NazevLodi",
                table: "Prihlasky",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CisloPlachty",
                table: "Prihlasky");

            migrationBuilder.DropColumn(
                name: "MajitelJmeno",
                table: "Prihlasky");

            migrationBuilder.DropColumn(
                name: "NazevLodi",
                table: "Prihlasky");
        }
    }
}
