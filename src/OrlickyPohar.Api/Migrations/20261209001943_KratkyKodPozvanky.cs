using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class KratkyKodPozvanky : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OtiskKratky",
                table: "Pozvanky",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Pozvanky_OtiskKratky",
                table: "Pozvanky",
                column: "OtiskKratky",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Pozvanky_OtiskKratky",
                table: "Pozvanky");

            migrationBuilder.DropColumn(
                name: "OtiskKratky",
                table: "Pozvanky");
        }
    }
}
