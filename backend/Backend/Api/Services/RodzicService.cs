using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class RodzicService : IRodzicService
{
    private readonly ApplicationDbContext _dbContext;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<ApplicationRole> _roleManager;

    public RodzicService(
        ApplicationDbContext dbContext,
        UserManager<ApplicationUser> userManager,
        RoleManager<ApplicationRole> roleManager)
    {
        _dbContext = dbContext;
        _userManager = userManager;
        _roleManager = roleManager;
    }

    public async Task<IReadOnlyCollection<RodzicDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _dbContext.Rodzice.AsNoTracking()
            .OrderBy(rodzic => rodzic.Id)
            .Select(rodzic => new RodzicDto
            {
                Id = rodzic.Id,
                UzytkownikId = rodzic.UzytkownikId,
                Imie = rodzic.Imie,
                Nazwisko = rodzic.Nazwisko,
                KodPinOdbior = rodzic.KodPinOdbior,
                TelefonKontaktowy = rodzic.TelefonKontaktowy
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<RodzicDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbContext.Rodzice.AsNoTracking()
            .Where(rodzic => rodzic.Id == id)
            .Select(rodzic => new RodzicDto
            {
                Id = rodzic.Id,
                UzytkownikId = rodzic.UzytkownikId,
                Imie = rodzic.Imie,
                Nazwisko = rodzic.Nazwisko,
                KodPinOdbior = rodzic.KodPinOdbior,
                TelefonKontaktowy = rodzic.TelefonKontaktowy
            })
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<RodzicDto> CreateAsync(RodzicDto dto, CancellationToken cancellationToken = default)
    {
        var entity = new Rodzic
        {
            UzytkownikId = dto.UzytkownikId,
            Imie = dto.Imie,
            Nazwisko = dto.Nazwisko,
            KodPinOdbior = dto.KodPinOdbior,
            TelefonKontaktowy = dto.TelefonKontaktowy
        };
        _dbContext.Rodzice.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return MapToDto(entity);
    }

    public async Task<(RodzicDto? Rodzic, IReadOnlyCollection<string> Errors)> CreateWithAccountAsync(
        CreateRodzicRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!await _roleManager.RoleExistsAsync(SystemRoles.Rodzic))
        {
            return (null, new[] { "Rola Rodzic nie została skonfigurowana." });
        }

        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(cancellationToken)
            : null;

        var user = new ApplicationUser
        {
            Email = request.Email.Trim(),
            UserName = request.UserName.Trim(),
            PhoneNumber = string.IsNullOrWhiteSpace(request.TelefonKontaktowy) ? null : request.TelefonKontaktowy.Trim(),
            EmailConfirmed = true
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            return (null, createResult.Errors.Select(error => error.Description).ToArray());
        }

        var roleResult = await _userManager.AddToRoleAsync(user, SystemRoles.Rodzic);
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

        var rodzic = new Rodzic
        {
            UzytkownikId = user.Id,
            Imie = request.Imie.Trim(),
            Nazwisko = request.Nazwisko.Trim(),
            KodPinOdbior = string.IsNullOrWhiteSpace(request.KodPinOdbior) ? null : request.KodPinOdbior.Trim(),
            TelefonKontaktowy = string.IsNullOrWhiteSpace(request.TelefonKontaktowy) ? null : request.TelefonKontaktowy.Trim()
        };

        _dbContext.Rodzice.Add(rodzic);
        await _dbContext.SaveChangesAsync(cancellationToken);

        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return (MapToDto(rodzic), Array.Empty<string>());
    }

    public async Task<bool> UpdateAsync(int id, RodzicDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.Rodzice.FirstOrDefaultAsync(rodzic => rodzic.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        entity.Imie = dto.Imie;
        entity.Nazwisko = dto.Nazwisko;
        entity.KodPinOdbior = dto.KodPinOdbior;
        entity.TelefonKontaktowy = dto.TelefonKontaktowy;
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.Rodzice.FirstOrDefaultAsync(rodzic => rodzic.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        _dbContext.Rodzice.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static RodzicDto MapToDto(Rodzic entity)
    {
        return new RodzicDto
        {
            Id = entity.Id,
            UzytkownikId = entity.UzytkownikId,
            Imie = entity.Imie,
            Nazwisko = entity.Nazwisko,
            KodPinOdbior = entity.KodPinOdbior,
            TelefonKontaktowy = entity.TelefonKontaktowy
        };
    }
}
