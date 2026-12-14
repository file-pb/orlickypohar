using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class KlicLodiUZarizeni : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "KlicLodiId",
                table: "Zarizeni",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "KlicNaRegatuId",
                table: "Zarizeni",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Zarizeni_KlicLodiId",
                table: "Zarizeni",
                column: "KlicLodiId");

            migrationBuilder.CreateIndex(
                name: "IX_Zarizeni_KlicNaRegatuId",
                table: "Zarizeni",
                column: "KlicNaRegatuId");

            migrationBuilder.AddForeignKey(
                name: "FK_Zarizeni_Klice_KlicLodiId",
                table: "Zarizeni",
                column: "KlicLodiId",
                principalTable: "Klice",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Zarizeni_Klice_KlicNaRegatuId",
                table: "Zarizeni",
                column: "KlicNaRegatuId",
                principalTable: "Klice",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Zarizeni_Klice_KlicLodiId",
                table: "Zarizeni");

            migrationBuilder.DropForeignKey(
                name: "FK_Zarizeni_Klice_KlicNaRegatuId",
                table: "Zarizeni");

            migrationBuilder.DropIndex(
                name: "IX_Zarizeni_KlicLodiId",
                table: "Zarizeni");

            migrationBuilder.DropIndex(
                name: "IX_Zarizeni_KlicNaRegatuId",
                table: "Zarizeni");

            migrationBuilder.DropColumn(
                name: "KlicLodiId",
                table: "Zarizeni");

            migrationBuilder.DropColumn(
                name: "KlicNaRegatuId",
                table: "Zarizeni");
        }
    }
}
