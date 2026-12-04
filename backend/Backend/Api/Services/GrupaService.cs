using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class GrupaService : IGrupaService
{
    private readonly ApplicationDbContext _dbContext;

    public GrupaService(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyCollection<GrupaDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _dbContext.Grupy.AsNoTracking()
            .OrderBy(grupa => grupa.Id)
            .Select(grupa => new GrupaDto
            {
                Id = grupa.Id,
                Nazwa = grupa.Nazwa,
                WiekDzieci = grupa.WiekDzieci,
                SalaId = grupa.SalaId,
                PracownikIds = grupa.Pracownicy.Select(item => item.PracownikId).ToList()
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<GrupaDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbContext.Grupy.AsNoTracking()
            .Where(grupa => grupa.Id == id)
            .Select(grupa => new GrupaDto
            {
                Id = grupa.Id,
                Nazwa = grupa.Nazwa,
                WiekDzieci = grupa.WiekDzieci,
                SalaId = grupa.SalaId,
                PracownikIds = grupa.Pracownicy.Select(item => item.PracownikId).ToList()
            })
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<GrupaDto> CreateAsync(GrupaDto dto, CancellationToken cancellationToken = default)
    {
        var pracownicy = await FindPracownicyAsync(dto.PracownikIds, cancellationToken);
        var entity = new Grupa
        {
            Nazwa = dto.Nazwa,
            WiekDzieci = dto.WiekDzieci,
            SalaId = dto.SalaId,
            Pracownicy = pracownicy
                .Select(pracownik => new PracownikGrupa { Pracownik = pracownik })
                .ToList()
        };
        _dbContext.Grupy.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return MapToDto(entity);
    }

    public async Task<bool> UpdateAsync(int id, GrupaDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.Grupy
            .Include(grupa => grupa.Pracownicy)
            .FirstOrDefaultAsync(grupa => grupa.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        var pracownicy = await FindPracownicyAsync(dto.PracownikIds, cancellationToken);
        entity.Nazwa = dto.Nazwa;
        entity.WiekDzieci = dto.WiekDzieci;
        entity.SalaId = dto.SalaId;
        var existingIds = entity.Pracownicy
            .Select(membership => membership.PracownikId)
            .ToHashSet();
        var targetIds = pracownicy.Select(pracownik => pracownik.Id).ToHashSet();
        var membershipsToRemove = entity.Pracownicy
            .Where(membership => !targetIds.Contains(membership.PracownikId))
            .ToArray();
        _dbContext.PracownicyGrupy.RemoveRange(membershipsToRemove);
        foreach (var pracownik in pracownicy.Where(employee => !existingIds.Contains(employee.Id)))
        {
            entity.Pracownicy.Add(new PracownikGrupa
            {
                PracownikId = pracownik.Id,
                GrupaId = entity.Id
            });
        }
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.Grupy
            .Include(grupa => grupa.Pracownicy)
            .FirstOrDefaultAsync(grupa => grupa.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        _dbContext.PracownicyGrupy.RemoveRange(entity.Pracownicy);
        _dbContext.Grupy.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> AddPracownikAsync(
        int grupaId,
        int pracownikId,
        CancellationToken cancellationToken = default)
    {
        var group = await _dbContext.Grupy
            .Include(item => item.Pracownicy)
            .FirstOrDefaultAsync(item => item.Id == grupaId, cancellationToken);
        if (group is null)
        {
            return false;
        }

        if (group.Pracownicy.Any(membership => membership.PracownikId == pracownikId))
        {
            throw new InvalidOperationException("Pracownik jest już przypisany do tej grupy.");
        }

        if (!await _dbContext.Pracownicy.AnyAsync(
                employee => employee.Id == pracownikId,
                cancellationToken))
        {
            throw new ArgumentException("Pracownik nie istnieje.");
        }

        group.Pracownicy.Add(new PracownikGrupa
        {
            PracownikId = pracownikId,
            GrupaId = grupaId
        });
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> RemovePracownikAsync(
        int grupaId,
        int pracownikId,
        CancellationToken cancellationToken = default)
    {
        var membership = await _dbContext.PracownicyGrupy
            .FirstOrDefaultAsync(item =>
                item.GrupaId == grupaId && item.PracownikId == pracownikId,
                cancellationToken);
        if (membership is null)
        {
            return false;
        }

        _dbContext.PracownicyGrupy.Remove(membership);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task<List<Pracownik>> FindPracownicyAsync(
        IReadOnlyCollection<int> pracownikIds,
        CancellationToken cancellationToken)
    {
        var distinctIds = pracownikIds.Distinct().ToArray();
        if (distinctIds.Length != pracownikIds.Count)
        {
            throw new ArgumentException("Identyfikatory pracowników nie mogą się powtarzać.");
        }

        var pracownicy = await _dbContext.Pracownicy
            .Where(pracownik => distinctIds.Contains(pracownik.Id))
            .ToListAsync(cancellationToken);
        if (pracownicy.Count != distinctIds.Length)
        {
            throw new ArgumentException("Co najmniej jeden pracownik nie istnieje.");
        }

        return pracownicy;
    }

    private static GrupaDto MapToDto(Grupa entity)
    {
        return new GrupaDto
        {
            Id = entity.Id,
            Nazwa = entity.Nazwa,
            WiekDzieci = entity.WiekDzieci,
            SalaId = entity.SalaId,
            PracownikIds = entity.Pracownicy.Select(item => item.PracownikId).ToList()
        };
    }
}
