using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class PracownikService : IPracownikService
{
    private readonly ApplicationDbContext _dbContext;

    public PracownikService(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyCollection<PracownikDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _dbContext.Pracownicy.AsNoTracking()
            .OrderBy(pracownik => pracownik.Id)
            .Select(pracownik => new PracownikDto
            {
                Id = pracownik.Id,
                                UzytkownikId = pracownik.UzytkownikId,
                Imie = pracownik.Imie,
                Nazwisko = pracownik.Nazwisko,
                Stanowisko = pracownik.Stanowisko
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<PracownikDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbContext.Pracownicy.AsNoTracking()
            .Where(pracownik => pracownik.Id == id)
            .Select(pracownik => new PracownikDto
            {
                Id = pracownik.Id,
                                UzytkownikId = pracownik.UzytkownikId,
                Imie = pracownik.Imie,
                Nazwisko = pracownik.Nazwisko,
                Stanowisko = pracownik.Stanowisko
            })
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<PracownikDto> CreateAsync(PracownikDto dto, CancellationToken cancellationToken = default)
    {
        var entity = new Pracownik
        {
            UzytkownikId = dto.UzytkownikId,
            Imie = dto.Imie,
            Nazwisko = dto.Nazwisko,
        };
<<<<<<< Updated upstream
        _dbContext.Pracownicy.Add(entity);
=======

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            return (null, createResult.Errors.Select(error => error.Description).ToArray());
        }

        var roleResult = await _userManager.AddToRoleAsync(user, request.Rola);
        if (!roleResult.Succeeded)
        {
            if (transaction is not null)
            {
                await transaction.RollbackAsync(cancellationToken);
            }
            else
            {
                await _userManager.DeleteAsync(user);
            }

            return (null, roleResult.Errors.Select(error => error.Description).ToArray());
        }

        var employee = new Pracownik
        {
            UzytkownikId = user.Id,
            Imie = request.Imie.Trim(),
            Nazwisko = request.Nazwisko.Trim(),
            Stanowisko = string.IsNullOrWhiteSpace(request.Stanowisko) ? request.Rola : request.Stanowisko.Trim()
        };
        _dbContext.Pracownicy.Add(employee);
>>>>>>> Stashed changes
        await _dbContext.SaveChangesAsync(cancellationToken);
        return MapToDto(entity);
    }

    public async Task<bool> UpdateAsync(int id, PracownikDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.Pracownicy.FirstOrDefaultAsync(pracownik => pracownik.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        entity.UzytkownikId = dto.UzytkownikId;
        entity.Imie = dto.Imie;
        entity.Nazwisko = dto.Nazwisko;
        entity.Stanowisko = dto.Stanowisko;
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.Pracownicy.FirstOrDefaultAsync(pracownik => pracownik.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        _dbContext.Pracownicy.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static PracownikDto MapToDto(Pracownik entity)
    {
        return new PracownikDto
        {
            Id = entity.Id,
                            UzytkownikId = entity.UzytkownikId,
            Imie = entity.Imie,
            Nazwisko = entity.Nazwisko,
            Stanowisko = entity.Stanowisko
        };
    }
}
