using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class NieobecnoscPracownikaService : INieobecnoscPracownikaService
{
    private readonly ApplicationDbContext _dbContext;

    public NieobecnoscPracownikaService(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyCollection<NieobecnoscPracownikaDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _dbContext.NieobecnosciPracownikow.AsNoTracking()
            .OrderBy(nieobecnoscPracownika => nieobecnoscPracownika.Id)
            .Select(nieobecnoscPracownika => new NieobecnoscPracownikaDto
            {
                Id = nieobecnoscPracownika.Id,
                                PracownikId = nieobecnoscPracownika.PracownikId,
                                ZastepcaId = nieobecnoscPracownika.ZastepcaId,
                                Powod = nieobecnoscPracownika.Powod,
                                DataOd = nieobecnoscPracownika.DataOd,
                                DataDo = nieobecnoscPracownika.DataDo
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<NieobecnoscPracownikaDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
<<<<<<< Updated upstream
        return await _dbContext.NieobecnosciPracownikow.AsNoTracking()
            .Where(nieobecnoscPracownika => nieobecnoscPracownika.Id == id)
            .Select(nieobecnoscPracownika => new NieobecnoscPracownikaDto
            {
                Id = nieobecnoscPracownika.Id,
                                PracownikId = nieobecnoscPracownika.PracownikId,
                                ZastepcaId = nieobecnoscPracownika.ZastepcaId,
                                Powod = nieobecnoscPracownika.Powod,
                                DataOd = nieobecnoscPracownika.DataOd,
                                DataDo = nieobecnoscPracownika.DataDo
            })
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<NieobecnoscPracownikaDto> CreateAsync(NieobecnoscPracownikaDto dto, CancellationToken cancellationToken = default)
    {
        var entity = new NieobecnoscPracownika
        {
            PracownikId = dto.PracownikId,
            ZastepcaId = dto.ZastepcaId,
            Powod = dto.Powod,
            DataOd = dto.DataOd,
            DataDo = dto.DataDo,
=======
        ValidateDateRange(request.DataOd, request.DataDo);

        int employeeId;
        if (request.PracownikId.HasValue)
        {
            var exists = await _dbContext.Pracownicy
                .AnyAsync(p => p.Id == request.PracownikId.Value, cancellationToken);
            if (!exists)
            {
                throw new ArgumentException("Wskazany pracownik nie istnieje.");
            }

            employeeId = request.PracownikId.Value;
        }
        else
        {
            employeeId = await FindEmployeeIdAsync(userId, cancellationToken);
        }

        if (request.ZastepcaId.HasValue)
        {
            if (request.ZastepcaId.Value == employeeId)
            {
                throw new ArgumentException("Pracownik nie może być swoim własnym zastępcą.");
            }

            var subExists = await _dbContext.Pracownicy
                .AnyAsync(p => p.Id == request.ZastepcaId.Value, cancellationToken);
            if (!subExists)
            {
                throw new ArgumentException("Wskazany zastępca nie istnieje.");
            }
        }

        var absence = new NieobecnoscPracownika
        {
            PracownikId = employeeId,
            ZastepcaId = request.ZastepcaId,
            Powod = request.Powod.Trim(),
            DataOd = request.DataOd,
            DataDo = request.DataDo,
            Status = request.ZastepcaId.HasValue
                ? NieobecnoscPracownikaStatus.Zaakceptowana
                : NieobecnoscPracownikaStatus.OczekujeNaAkceptacje,
            DataZgloszeniaUtc = DateTimeOffset.UtcNow
>>>>>>> Stashed changes
        };
        _dbContext.NieobecnosciPracownikow.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return MapToDto(entity);
    }

    public async Task<bool> UpdateAsync(int id, NieobecnoscPracownikaDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.NieobecnosciPracownikow.FirstOrDefaultAsync(nieobecnoscPracownika => nieobecnoscPracownika.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        entity.PracownikId = dto.PracownikId;
        entity.ZastepcaId = dto.ZastepcaId;
        entity.Powod = dto.Powod;
        entity.DataOd = dto.DataOd;
        entity.DataDo = dto.DataDo;
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.NieobecnosciPracownikow.FirstOrDefaultAsync(nieobecnoscPracownika => nieobecnoscPracownika.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        _dbContext.NieobecnosciPracownikow.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static NieobecnoscPracownikaDto MapToDto(NieobecnoscPracownika entity)
    {
        return new NieobecnoscPracownikaDto
        {
            Id = entity.Id,
                            PracownikId = entity.PracownikId,
                            ZastepcaId = entity.ZastepcaId,
                            Powod = entity.Powod,
                            DataOd = entity.DataOd,
                            DataDo = entity.DataDo
        };
    }
}
