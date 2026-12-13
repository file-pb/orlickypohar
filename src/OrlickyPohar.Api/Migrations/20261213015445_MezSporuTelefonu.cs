using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class MezSporuTelefonu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "NaMezSporuM",
                table: "ZmenyNastaveniTrackeru",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ZMezSporuM",
                table: "ZmenyNastaveniTrackeru",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MezSporuM",
                table: "NastaveniTrackeru",
                type: "integer",
                nullable: false,
                // Existující regaty dostanou výchozích 200 m, ne nulu:
                // mez 0 by z každé lodi se dvěma telefony udělala spor.
                defaultValue: 200);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "NaMezSporuM",
                table: "ZmenyNastaveniTrackeru");

            migrationBuilder.DropColumn(
                name: "ZMezSporuM",
                table: "ZmenyNastaveniTrackeru");

            migrationBuilder.DropColumn(
                name: "MezSporuM",
                table: "NastaveniTrackeru");
        }
    }
}
