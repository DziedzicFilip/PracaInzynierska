using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Api.Migrations
{
    /// <inheritdoc />
    public partial class AddEmployeeSchedulesAndAbsenceWorkflow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Grupy_Pracownicy_WychowawcaId",
                table: "Grupy");

            migrationBuilder.DropIndex(
                name: "IX_Grupy_WychowawcaId",
                table: "Grupy");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "DataDecyzjiUtc",
                table: "NieobecnosciPracownikow",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "DataZgloszeniaUtc",
                table: "NieobecnosciPracownikow",
                type: "datetimeoffset",
                nullable: false,
                defaultValueSql: "TODATETIMEOFFSET(SYSUTCDATETIME(), '+00:00')");

            migrationBuilder.AddColumn<int>(
                name: "DecydentUzytkownikId",
                table: "NieobecnosciPracownikow",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "NieobecnosciPracownikow",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "Zaakceptowana");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "TerminOdpowiedziUtc",
                table: "NieobecnosciPracownikow",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UwagiDecyzji",
                table: "NieobecnosciPracownikow",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "NieobecnosciZastepstwa",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    NieobecnoscPracownikaId = table.Column<int>(type: "int", nullable: false),
                    PracownikId = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    DataOdpowiedziUtc = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NieobecnosciZastepstwa", x => x.Id);
                    table.ForeignKey(
                        name: "FK_NieobecnosciZastepstwa_NieobecnosciPracownikow_NieobecnoscPracownikaId",
                        column: x => x.NieobecnoscPracownikaId,
                        principalTable: "NieobecnosciPracownikow",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_NieobecnosciZastepstwa_Pracownicy_PracownikId",
                        column: x => x.PracownikId,
                        principalTable: "Pracownicy",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "PracownicyGrupy",
                columns: table => new
                {
                    PracownikId = table.Column<int>(type: "int", nullable: false),
                    GrupaId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PracownicyGrupy", x => new { x.PracownikId, x.GrupaId });
                    table.ForeignKey(
                        name: "FK_PracownicyGrupy_Grupy_GrupaId",
                        column: x => x.GrupaId,
                        principalTable: "Grupy",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_PracownicyGrupy_Pracownicy_PracownikId",
                        column: x => x.PracownikId,
                        principalTable: "Pracownicy",
                        principalColumn: "Id");
                });

            migrationBuilder.Sql(
                "INSERT INTO [PracownicyGrupy] ([PracownikId], [GrupaId]) " +
                "SELECT [WychowawcaId], [Id] FROM [Grupy];");

            migrationBuilder.Sql(
                "INSERT INTO [NieobecnosciZastepstwa] " +
                "([NieobecnoscPracownikaId], [PracownikId], [Status]) " +
                "SELECT [Id], [ZastepcaId], N'Przyjeto' " +
                "FROM [NieobecnosciPracownikow] WHERE [ZastepcaId] IS NOT NULL;");

            migrationBuilder.DropColumn(
                name: "WychowawcaId",
                table: "Grupy");

            migrationBuilder.CreateTable(
                name: "RegulyGrafikuPracy",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PracownikId = table.Column<int>(type: "int", nullable: false),
                    DzienTygodnia = table.Column<int>(type: "int", nullable: false),
                    GodzinaRozpoczecia = table.Column<TimeOnly>(type: "time", nullable: false),
                    GodzinaZakonczenia = table.Column<TimeOnly>(type: "time", nullable: false),
                    DataOd = table.Column<DateOnly>(type: "date", nullable: false),
                    DataDo = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RegulyGrafikuPracy", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RegulyGrafikuPracy_Pracownicy_PracownikId",
                        column: x => x.PracownikId,
                        principalTable: "Pracownicy",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_NieobecnosciZastepstwa_NieobecnoscPracownikaId_PracownikId",
                table: "NieobecnosciZastepstwa",
                columns: new[] { "NieobecnoscPracownikaId", "PracownikId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_NieobecnosciZastepstwa_PracownikId",
                table: "NieobecnosciZastepstwa",
                column: "PracownikId");

            migrationBuilder.CreateIndex(
                name: "IX_PracownicyGrupy_GrupaId",
                table: "PracownicyGrupy",
                column: "GrupaId");

            migrationBuilder.CreateIndex(
                name: "IX_RegulyGrafikuPracy_PracownikId_DzienTygodnia_DataOd",
                table: "RegulyGrafikuPracy",
                columns: new[] { "PracownikId", "DzienTygodnia", "DataOd" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "WychowawcaId",
                table: "Grupy",
                type: "int",
                nullable: true);

            migrationBuilder.Sql(
                "UPDATE [g] SET [WychowawcaId] = " +
                "COALESCE((SELECT MIN([pg].[PracownikId]) FROM [PracownicyGrupy] AS [pg] " +
                "WHERE [pg].[GrupaId] = [g].[Id]), " +
                "(SELECT MIN([p].[Id]) FROM [Pracownicy] AS [p])) " +
                "FROM [Grupy] AS [g];");

            migrationBuilder.CreateIndex(
                name: "IX_Grupy_WychowawcaId",
                table: "Grupy",
                column: "WychowawcaId");

            migrationBuilder.AddForeignKey(
                name: "FK_Grupy_Pracownicy_WychowawcaId",
                table: "Grupy",
                column: "WychowawcaId",
                principalTable: "Pracownicy",
                principalColumn: "Id");

            migrationBuilder.DropTable(
                name: "NieobecnosciZastepstwa");

            migrationBuilder.DropTable(
                name: "PracownicyGrupy");

            migrationBuilder.DropTable(
                name: "RegulyGrafikuPracy");

            migrationBuilder.DropColumn(
                name: "DataDecyzjiUtc",
                table: "NieobecnosciPracownikow");

            migrationBuilder.DropColumn(
                name: "DataZgloszeniaUtc",
                table: "NieobecnosciPracownikow");

            migrationBuilder.DropColumn(
                name: "DecydentUzytkownikId",
                table: "NieobecnosciPracownikow");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "NieobecnosciPracownikow");

            migrationBuilder.DropColumn(
                name: "TerminOdpowiedziUtc",
                table: "NieobecnosciPracownikow");

            migrationBuilder.DropColumn(
                name: "UwagiDecyzji",
                table: "NieobecnosciPracownikow");

        }
    }
}
