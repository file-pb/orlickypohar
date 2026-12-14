using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class JednotnaPrihlaska : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Druh",
                table: "Ucasti",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ZmenaKapitana",
                table: "Ucasti",
                type: "integer",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Druh",
                table: "Ucasti");

            migrationBuilder.DropColumn(
                name: "ZmenaKapitana",
                table: "Ucasti");
        }
    }
}
