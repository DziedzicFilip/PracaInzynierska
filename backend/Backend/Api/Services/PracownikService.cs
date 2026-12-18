using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class PracownikService : IPracownikService
{
    private readonly ApplicationDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<ApplicationRole> _roleManager;

    public PracownikService(
        ApplicationDbContext dbContext,
        UserManager<ApplicationUser> userManager,
        RoleManager<ApplicationRole> roleManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _roleManager = roleManager;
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

    public async Task<(PracownikDto? Pracownik, IReadOnlyCollection<string> Errors)> CreateWithAccountAsync(
        CreatePracownikRequest request,
        CancellationToken cancellationToken = default)
    {
        var role = request.Rola.Trim();
        if (!SystemRoles.EmployeeRoles.Contains(role, StringComparer.Ordinal))
        {
            return (null, new[] { "Wybrana rola pracownika jest nieprawidłowa." });
        }

        if (!await _roleManager.RoleExistsAsync(role))
        {
            return (null, new[] { $"Rola {role} nie została skonfigurowana." });
        }

        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        var user = new ApplicationUser
        {
            Email = request.Email.Trim(),
            UserName = request.UserName.Trim(),
            EmailConfirmed = true
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            return (null, createResult.Errors.Select(error => error.Description).ToArray());
        }

        var roleResult = await _userManager.AddToRoleAsync(user, role);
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

        var entity = new Pracownik
        {
            UzytkownikId = user.Id,
            Imie = request.Imie.Trim(),
            Nazwisko = request.Nazwisko.Trim(),
            Stanowisko = string.IsNullOrWhiteSpace(request.Stanowisko) ? null : request.Stanowisko.Trim()
        };
        _dbContext.Pracownicy.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);

        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return (MapToDto(entity), Array.Empty<string>());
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
