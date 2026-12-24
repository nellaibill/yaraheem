using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ecommerce.Database.Migrations.Migrations.DineIn
{
    /// <inheritdoc />
    public partial class AddTokenRoundOffAndBillerToDineIn : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "billed_by_name",
                schema: "dinein",
                table: "table_sessions",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "billed_by_user_id",
                schema: "dinein",
                table: "table_sessions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "prices_include_tax",
                schema: "dinein",
                table: "table_sessions",
                type: "boolean",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "round_off_amount",
                schema: "dinein",
                table: "table_sessions",
                type: "numeric(10,2)",
                precision: 10,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "token_number",
                schema: "dinein",
                table: "table_sessions",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "category_name",
                schema: "dinein",
                table: "dine_in_round_items",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "token_sequences",
                schema: "dinein",
                columns: table => new
                {
                    day = table.Column<DateOnly>(type: "date", nullable: false),
                    last_number = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_token_sequences", x => x.day);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "token_sequences",
                schema: "dinein");

            migrationBuilder.DropColumn(
                name: "billed_by_name",
                schema: "dinein",
                table: "table_sessions");

            migrationBuilder.DropColumn(
                name: "billed_by_user_id",
                schema: "dinein",
                table: "table_sessions");

            migrationBuilder.DropColumn(
                name: "prices_include_tax",
                schema: "dinein",
                table: "table_sessions");

            migrationBuilder.DropColumn(
                name: "round_off_amount",
                schema: "dinein",
                table: "table_sessions");

            migrationBuilder.DropColumn(
                name: "token_number",
                schema: "dinein",
                table: "table_sessions");

            migrationBuilder.DropColumn(
                name: "category_name",
                schema: "dinein",
                table: "dine_in_round_items");
        }
    }
}
