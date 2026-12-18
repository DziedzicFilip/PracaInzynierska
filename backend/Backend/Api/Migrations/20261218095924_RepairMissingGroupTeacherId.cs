using Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Api.Migrations;

[DbContext(typeof(ApplicationDbContext))]
[Migration("20261218095924_RepairMissingGroupTeacherId")]
public partial class RepairMissingGroupTeacherId : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(
            @"IF COL_LENGTH(N'dbo.Grupy', N'WychowawcaId') IS NULL
              BEGIN
                  IF EXISTS (SELECT 1 FROM dbo.Grupy)
                  BEGIN
                      ;THROW 51000, 'Nie można dodać WychowawcaId: tabela Grupy zawiera rekordy bez przypisanego wychowawcy.', 1;
                  END;

                  ALTER TABLE dbo.Grupy ADD WychowawcaId int NOT NULL;
              END;

              IF NOT EXISTS
              (
                  SELECT 1
                  FROM sys.indexes
                  WHERE object_id = OBJECT_ID(N'dbo.Grupy')
                    AND name = N'IX_Grupy_WychowawcaId'
              )
              BEGIN
                  CREATE INDEX IX_Grupy_WychowawcaId ON dbo.Grupy(WychowawcaId);
              END;

              IF NOT EXISTS
              (
                  SELECT 1
                  FROM sys.foreign_keys
                  WHERE parent_object_id = OBJECT_ID(N'dbo.Grupy')
                    AND name = N'FK_Grupy_Pracownicy_WychowawcaId'
              )
              BEGIN
                  ALTER TABLE dbo.Grupy WITH CHECK
                      ADD CONSTRAINT FK_Grupy_Pracownicy_WychowawcaId
                      FOREIGN KEY (WychowawcaId) REFERENCES dbo.Pracownicy(Id);
                  ALTER TABLE dbo.Grupy CHECK CONSTRAINT FK_Grupy_Pracownicy_WychowawcaId;
              END;");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
    }
}
