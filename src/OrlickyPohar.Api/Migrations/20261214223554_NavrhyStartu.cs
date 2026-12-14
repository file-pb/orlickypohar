using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class NavrhyStartu : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Start",
                table: "ZapisyNavrhu",
                type: "jsonb",
                nullable: true);

            // Starší snímky návrhy ze startu nemají; prázdný seznam, ne null,
            // ať je kolekce při čtení vždycky seznam (ST10).
            migrationBuilder.Sql("UPDATE \"ZapisyNavrhu\" SET \"Start\" = '[]' WHERE \"Start\" IS NULL;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Start",
                table: "ZapisyNavrhu");
        }
    }
}
