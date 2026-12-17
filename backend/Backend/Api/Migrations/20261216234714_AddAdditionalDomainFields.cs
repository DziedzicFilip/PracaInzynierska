using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Migrations
{
    /// <inheritdoc />
    public partial class AddAdditionalDomainFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TelefonKontaktowy",
                table: "Rodzice",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Stanowisko",
                table: "Pracownicy",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LimitMiejsc",
                table: "Grupy",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Pesel",
                table: "Dzieci",
                type: "nvarchar(11)",
                maxLength: 11,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TelefonKontaktowy",
                table: "Rodzice");

            migrationBuilder.DropColumn(
                name: "Stanowisko",
                table: "Pracownicy");

            migrationBuilder.DropColumn(
                name: "LimitMiejsc",
                table: "Grupy");

            migrationBuilder.DropColumn(
                name: "Pesel",
                table: "Dzieci");
        }
    }
}
