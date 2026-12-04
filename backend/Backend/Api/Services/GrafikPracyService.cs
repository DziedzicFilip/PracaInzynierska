using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace Api.Services;

public class GrafikPracyService : IGrafikPracyService
{
    private readonly ApplicationDbContext _dbContext;

    public GrafikPracyService(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyCollection<GrafikPracyDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _dbContext.GrafikPracy.AsNoTracking()
            .OrderBy(grafikPracy => grafikPracy.Id)
            .Select(grafikPracy => new GrafikPracyDto
            {
                Id = grafikPracy.Id,
                                PracownikId = grafikPracy.PracownikId,
                                Data = grafikPracy.Data,
                                GodzinaRozpoczecia = grafikPracy.GodzinaRozpoczecia,
                                GodzinaZakonczenia = grafikPracy.GodzinaZakonczenia
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<GrafikPracyDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbContext.GrafikPracy.AsNoTracking()
            .Where(grafikPracy => grafikPracy.Id == id)
            .Select(grafikPracy => new GrafikPracyDto
            {
                Id = grafikPracy.Id,
                                PracownikId = grafikPracy.PracownikId,
                                Data = grafikPracy.Data,
                                GodzinaRozpoczecia = grafikPracy.GodzinaRozpoczecia,
                                GodzinaZakonczenia = grafikPracy.GodzinaZakonczenia
            })
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<GrafikPracyDto> CreateAsync(GrafikPracyDto dto, CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var entity = new GrafikPracy
        {
            PracownikId = dto.PracownikId,
            Data = dto.Data,
            GodzinaRozpoczecia = dto.GodzinaRozpoczecia,
            GodzinaZakonczenia = dto.GodzinaZakonczenia,
        };
        await ValidateAsync(entity, null, cancellationToken);
        _dbContext.GrafikPracy.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return MapToDto(entity);
    }

    public async Task<bool> UpdateAsync(int id, GrafikPracyDto dto, CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var entity = await _dbContext.GrafikPracy.FirstOrDefaultAsync(grafikPracy => grafikPracy.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        var updated = new GrafikPracy
        {
            PracownikId = dto.PracownikId,
            Data = dto.Data,
            GodzinaRozpoczecia = dto.GodzinaRozpoczecia,
            GodzinaZakonczenia = dto.GodzinaZakonczenia
        };
        await ValidateAsync(updated, id, cancellationToken);
        entity.PracownikId = updated.PracownikId;
        entity.Data = updated.Data;
        entity.GodzinaRozpoczecia = updated.GodzinaRozpoczecia;
        entity.GodzinaZakonczenia = updated.GodzinaZakonczenia;
        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.GrafikPracy.FirstOrDefaultAsync(grafikPracy => grafikPracy.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        _dbContext.GrafikPracy.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<IReadOnlyCollection<GrafikPracyWidokDto>> GetMyScheduleAsync(
        int userId,
        DateOnly dateFrom,
        DateOnly dateTo,
        CancellationToken cancellationToken = default)
    {
        if (dateTo < dateFrom || dateTo.DayNumber - dateFrom.DayNumber > 365)
        {
            throw new ArgumentException("Zakres dat musi być poprawny i nie może przekraczać 366 dni.");
        }

        var employeeId = await _dbContext.Pracownicy
            .Where(employee => employee.UzytkownikId == userId)
            .Select(employee => (int?)employee.Id)
            .FirstOrDefaultAsync(cancellationToken);
        if (!employeeId.HasValue)
        {
            throw new InvalidOperationException("Konto nie jest powiązane z pracownikiem.");
        }

        var entries = new List<GrafikPracyWidokDto>();
        await AddEmployeeShiftsAsync(
            entries,
            employeeId.Value,
            employeeId.Value,
            dateFrom,
            dateTo,
            false,
            null,
            cancellationToken);

        var ownAbsences = await _dbContext.NieobecnosciPracownikow
            .Where(absence => absence.PracownikId == employeeId.Value &&
                              absence.DataOd <= dateTo &&
                              absence.DataDo >= dateFrom)
            .ToListAsync(cancellationToken);
        foreach (var absence in ownAbsences)
        {
            var start = absence.DataOd < dateFrom ? dateFrom : absence.DataOd;
            var end = absence.DataDo > dateTo ? dateTo : absence.DataDo;
            for (var date = start; ; date = date.AddDays(1))
            {
                entries.Add(new GrafikPracyWidokDto
                {
                    Data = date,
                    PracownikId = employeeId.Value,
                    Typ = "Nieobecnosc",
                    Status = absence.Status,
                    NieobecnoscId = absence.Id
                });
                if (date == end)
                {
                    break;
                }
            }
        }

        var acceptedCoverages = await _dbContext.NieobecnosciPracownikow
            .Where(absence => absence.ZastepcaId == employeeId.Value &&
                              absence.Status == NieobecnoscPracownikaStatus.Zaakceptowana &&
                              absence.DataOd <= dateTo &&
                              absence.DataDo >= dateFrom)
            .ToListAsync(cancellationToken);
        foreach (var absence in acceptedCoverages)
        {
            var start = absence.DataOd < dateFrom ? dateFrom : absence.DataOd;
            var end = absence.DataDo > dateTo ? dateTo : absence.DataDo;
            await AddEmployeeShiftsAsync(
                entries,
                absence.PracownikId,
                employeeId.Value,
                start,
                end,
                true,
                absence.Id,
                cancellationToken);
        }

        return entries
            .OrderBy(entry => entry.Data)
            .ThenBy(entry => entry.GodzinaRozpoczecia)
            .ThenBy(entry => entry.Typ)
            .ToArray();
    }

    private async Task AddEmployeeShiftsAsync(
        List<GrafikPracyWidokDto> entries,
        int scheduleOwnerId,
        int assignedEmployeeId,
        DateOnly dateFrom,
        DateOnly dateTo,
        bool isSubstitution,
        int? absenceId,
        CancellationToken cancellationToken)
    {
        var datedShifts = await _dbContext.GrafikPracy
            .Where(shift => shift.PracownikId == scheduleOwnerId &&
                            shift.Data >= dateFrom &&
                            shift.Data <= dateTo)
            .ToListAsync(cancellationToken);
        entries.AddRange(datedShifts.Select(shift => new GrafikPracyWidokDto
        {
            Data = shift.Data,
            GodzinaRozpoczecia = shift.GodzinaRozpoczecia,
            GodzinaZakonczenia = shift.GodzinaZakonczenia,
            PracownikId = assignedEmployeeId,
            Typ = "Zmiana",
            NieobecnoscId = absenceId,
            CzyZastepstwo = isSubstitution
        }));

        var rules = await _dbContext.RegulyGrafikuPracy
            .Where(rule => rule.PracownikId == scheduleOwnerId &&
                           rule.DataOd <= dateTo &&
                           (!rule.DataDo.HasValue || rule.DataDo.Value >= dateFrom))
            .ToListAsync(cancellationToken);
        for (var date = dateFrom; ; date = date.AddDays(1))
        {
            entries.AddRange(rules
                .Where(rule => GrafikPracyRules.RuleAppliesOn(rule, date))
                .Select(rule => new GrafikPracyWidokDto
                {
                    Data = date,
                    GodzinaRozpoczecia = rule.GodzinaRozpoczecia,
                    GodzinaZakonczenia = rule.GodzinaZakonczenia,
                    PracownikId = assignedEmployeeId,
                    Typ = "Zmiana",
                    NieobecnoscId = absenceId,
                    CzyZastepstwo = isSubstitution
                }));
            if (date == dateTo)
            {
                break;
            }
        }
    }

    private static GrafikPracyDto MapToDto(GrafikPracy entity)
    {
        return new GrafikPracyDto
        {
            Id = entity.Id,
                            PracownikId = entity.PracownikId,
                            Data = entity.Data,
                            GodzinaRozpoczecia = entity.GodzinaRozpoczecia,
                            GodzinaZakonczenia = entity.GodzinaZakonczenia
        };
    }

    private async Task ValidateAsync(
        GrafikPracy shift,
        int? excludedId,
        CancellationToken cancellationToken)
    {
        if (shift.GodzinaZakonczenia <= shift.GodzinaRozpoczecia)
        {
            throw new ArgumentException("Godzina zakończenia musi być późniejsza niż rozpoczęcia.");
        }

        if (!await _dbContext.Pracownicy.AnyAsync(
                employee => employee.Id == shift.PracownikId,
                cancellationToken))
        {
            throw new ArgumentException("Pracownik nie istnieje.");
        }

        var sameDayShifts = await _dbContext.GrafikPracy
            .Where(existing => existing.PracownikId == shift.PracownikId &&
                               existing.Data == shift.Data &&
                               (!excludedId.HasValue || existing.Id != excludedId.Value))
            .ToListAsync(cancellationToken);
        if (sameDayShifts.Any(existing =>
                GrafikPracyRules.TimesOverlap(
                    shift.GodzinaRozpoczecia,
                    shift.GodzinaZakonczenia,
                    existing.GodzinaRozpoczecia,
                    existing.GodzinaZakonczenia)))
        {
            throw new ArgumentException("Zmiana nachodzi na istniejący wpis grafiku pracownika.");
        }

        var recurringRules = await _dbContext.RegulyGrafikuPracy
            .Where(rule => rule.PracownikId == shift.PracownikId &&
                           rule.DzienTygodnia == shift.Data.DayOfWeek &&
                           rule.DataOd <= shift.Data &&
                           (!rule.DataDo.HasValue || rule.DataDo.Value >= shift.Data))
            .ToListAsync(cancellationToken);
        if (recurringRules.Any(rule =>
                GrafikPracyRules.TimesOverlap(
                    shift.GodzinaRozpoczecia,
                    shift.GodzinaZakonczenia,
                    rule.GodzinaRozpoczecia,
                    rule.GodzinaZakonczenia)))
        {
            throw new ArgumentException("Zmiana nachodzi na regułę cykliczną pracownika.");
        }

        var acceptedCoverages = await _dbContext.NieobecnosciPracownikow
            .Where(absence => absence.ZastepcaId == shift.PracownikId &&
                              absence.Status == NieobecnoscPracownikaStatus.Zaakceptowana &&
                              absence.DataOd <= shift.Data &&
                              absence.DataDo >= shift.Data)
            .ToListAsync(cancellationToken);
        foreach (var coverage in acceptedCoverages)
        {
            var coveredDatedShifts = await _dbContext.GrafikPracy
                .Where(existing => existing.PracownikId == coverage.PracownikId &&
                                   existing.Data == shift.Data)
                .ToListAsync(cancellationToken);
            var coveredRules = await _dbContext.RegulyGrafikuPracy
                .Where(rule => rule.PracownikId == coverage.PracownikId &&
                               rule.DzienTygodnia == shift.Data.DayOfWeek &&
                               rule.DataOd <= shift.Data &&
                               (!rule.DataDo.HasValue || rule.DataDo.Value >= shift.Data))
                .ToListAsync(cancellationToken);
            if (coveredDatedShifts.Any(existing =>
                    GrafikPracyRules.TimesOverlap(
                        shift.GodzinaRozpoczecia,
                        shift.GodzinaZakonczenia,
                        existing.GodzinaRozpoczecia,
                        existing.GodzinaZakonczenia)) ||
                coveredRules.Any(rule =>
                    GrafikPracyRules.TimesOverlap(
                        shift.GodzinaRozpoczecia,
                        shift.GodzinaZakonczenia,
                        rule.GodzinaRozpoczecia,
                        rule.GodzinaZakonczenia)))
            {
                throw new ArgumentException(
                    "Zmiana nachodzi na przyjęte zastępstwo pracownika.");
            }
        }
    }
}
