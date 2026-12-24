using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ecommerce.Database.Migrations.Migrations.DineIn
{
    /// <inheritdoc />
    public partial class AddDineInBillNumbers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "bill_number",
                schema: "dinein",
                table: "table_sessions",
                type: "character varying(16)",
                maxLength: 16,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "bill_sequences",
                schema: "dinein",
                columns: table => new
                {
                    financial_year = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: false),
                    last_number = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_bill_sequences", x => x.financial_year);
                });

            migrationBuilder.CreateIndex(
                name: "ix_table_sessions_bill_number",
                schema: "dinein",
                table: "table_sessions",
                column: "bill_number",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "bill_sequences",
                schema: "dinein");

            migrationBuilder.DropIndex(
                name: "ix_table_sessions_bill_number",
                schema: "dinein",
                table: "table_sessions");

            migrationBuilder.DropColumn(
                name: "bill_number",
                schema: "dinein",
                table: "table_sessions");
        }
    }
}
