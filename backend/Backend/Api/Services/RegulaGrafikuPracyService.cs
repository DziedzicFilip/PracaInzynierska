using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace Api.Services;

public class RegulaGrafikuPracyService : IRegulaGrafikuPracyService
{
    private readonly ApplicationDbContext _dbContext;

    public RegulaGrafikuPracyService(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyCollection<RegulaGrafikuPracyDto>> GetAllAsync(
        CancellationToken cancellationToken = default)
    {
        var rules = await _dbContext.RegulyGrafikuPracy.AsNoTracking()
            .OrderBy(rule => rule.PracownikId)
            .ThenBy(rule => rule.DzienTygodnia)
            .ThenBy(rule => rule.DataOd)
            .ToListAsync(cancellationToken);
        return rules.Select(MapToDto).ToArray();
    }

    public async Task<RegulaGrafikuPracyDto?> GetByIdAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var rule = await _dbContext.RegulyGrafikuPracy.AsNoTracking()
            .Where(rule => rule.Id == id)
            .FirstOrDefaultAsync(cancellationToken);
        return rule is null ? null : MapToDto(rule);
    }

    public async Task<RegulaGrafikuPracyDto> CreateAsync(
        RegulaGrafikuPracyDto dto,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var entity = ToEntity(dto);
        await ValidateAsync(entity, null, cancellationToken);
        _dbContext.RegulyGrafikuPracy.Add(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return MapToDto(entity);
    }

    public async Task<bool> UpdateAsync(
        int id,
        RegulaGrafikuPracyDto dto,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var entity = await _dbContext.RegulyGrafikuPracy
            .FirstOrDefaultAsync(rule => rule.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        var updated = ToEntity(dto);
        updated.Id = id;
        await ValidateAsync(updated, id, cancellationToken);
        entity.PracownikId = updated.PracownikId;
        entity.DzienTygodnia = updated.DzienTygodnia;
        entity.GodzinaRozpoczecia = updated.GodzinaRozpoczecia;
        entity.GodzinaZakonczenia = updated.GodzinaZakonczenia;
        entity.DataOd = updated.DataOd;
        entity.DataDo = updated.DataDo;
        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.RegulyGrafikuPracy
            .FirstOrDefaultAsync(rule => rule.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        _dbContext.RegulyGrafikuPracy.Remove(entity);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task ValidateAsync(
        RegulaGrafikuPracy rule,
        int? excludedId,
        CancellationToken cancellationToken)
    {
        if (rule.GodzinaZakonczenia <= rule.GodzinaRozpoczecia)
        {
            throw new ArgumentException("Godzina zakończenia musi być późniejsza niż rozpoczęcia.");
        }

        if (!Enum.IsDefined(rule.DzienTygodnia))
        {
            throw new ArgumentException("Dzień tygodnia jest nieprawidłowy.");
        }

        if (rule.DataDo.HasValue && rule.DataDo.Value < rule.DataOd)
        {
            throw new ArgumentException("Data zakończenia reguły nie może poprzedzać daty rozpoczęcia.");
        }

        if (!GrafikPracyRules.RulesCanOverlapOnSameDay(rule, rule))
        {
            throw new ArgumentException("Zakres reguły nie obejmuje wskazanego dnia tygodnia.");
        }

        if (!await _dbContext.Pracownicy.AnyAsync(
                employee => employee.Id == rule.PracownikId,
                cancellationToken))
        {
            throw new ArgumentException("Pracownik nie istnieje.");
        }

        var datedShifts = await _dbContext.GrafikPracy
            .Where(shift => shift.PracownikId == rule.PracownikId &&
                            shift.Data >= rule.DataOd &&
                            (!rule.DataDo.HasValue || shift.Data <= rule.DataDo.Value))
            .ToListAsync(cancellationToken);
        if (datedShifts.Any(shift =>
                shift.Data.DayOfWeek == rule.DzienTygodnia &&
                GrafikPracyRules.TimesOverlap(
                    rule.GodzinaRozpoczecia,
                    rule.GodzinaZakonczenia,
                    shift.GodzinaRozpoczecia,
                    shift.GodzinaZakonczenia)))
        {
            throw new ArgumentException("Reguła nachodzi na istniejący wpis grafiku pracownika.");
        }

        var acceptedCoverages = await _dbContext.NieobecnosciPracownikow
            .Where(absence => absence.ZastepcaId == rule.PracownikId &&
                              absence.Status == NieobecnoscPracownikaStatus.Zaakceptowana &&
                              absence.DataOd <= (rule.DataDo ?? DateOnly.MaxValue) &&
                              absence.DataDo >= rule.DataOd)
            .ToListAsync(cancellationToken);
        foreach (var coverage in acceptedCoverages)
        {
            var overlapStart = rule.DataOd > coverage.DataOd ? rule.DataOd : coverage.DataOd;
            var overlapEnd = rule.DataDo.HasValue && rule.DataDo.Value < coverage.DataDo
                ? rule.DataDo.Value
                : coverage.DataDo;
            var coveredDatedShifts = await _dbContext.GrafikPracy
                .Where(shift => shift.PracownikId == coverage.PracownikId &&
                                shift.Data >= overlapStart &&
                                shift.Data <= overlapEnd)
                .ToListAsync(cancellationToken);
            var coveredRules = await _dbContext.RegulyGrafikuPracy
                .Where(existing => existing.PracownikId == coverage.PracownikId &&
                                   existing.DzienTygodnia == rule.DzienTygodnia)
                .ToListAsync(cancellationToken);

            if (coveredDatedShifts.Any(shift =>
                    shift.Data.DayOfWeek == rule.DzienTygodnia &&
                    GrafikPracyRules.TimesOverlap(
                        rule.GodzinaRozpoczecia,
                        rule.GodzinaZakonczenia,
                        shift.GodzinaRozpoczecia,
                        shift.GodzinaZakonczenia)) ||
                coveredRules.Any(existing =>
                    GrafikPracyRules.RulesCanOverlapOnSameDay(
                        rule, existing, coverage.DataOd, coverage.DataDo) &&
                    GrafikPracyRules.TimesOverlap(
                        rule.GodzinaRozpoczecia,
                        rule.GodzinaZakonczenia,
                        existing.GodzinaRozpoczecia,
                        existing.GodzinaZakonczenia)))
            {
                throw new ArgumentException("Reguła nachodzi na przyjęte zastępstwo pracownika.");
            }
        }

        var otherRules = await _dbContext.RegulyGrafikuPracy
            .Where(existing => existing.PracownikId == rule.PracownikId &&
                               existing.DzienTygodnia == rule.DzienTygodnia &&
                               (!excludedId.HasValue || existing.Id != excludedId.Value))
            .ToListAsync(cancellationToken);
        if (otherRules.Any(existing =>
                GrafikPracyRules.RulesCanOverlapOnSameDay(rule, existing) &&
                GrafikPracyRules.TimesOverlap(
                    rule.GodzinaRozpoczecia,
                    rule.GodzinaZakonczenia,
                    existing.GodzinaRozpoczecia,
                    existing.GodzinaZakonczenia)))
        {
            throw new ArgumentException("Reguła nachodzi na inną regułę grafiku pracownika.");
        }
    }

    private static RegulaGrafikuPracy ToEntity(RegulaGrafikuPracyDto dto) =>
        new()
        {
            PracownikId = dto.PracownikId,
            DzienTygodnia = dto.DzienTygodnia,
            GodzinaRozpoczecia = dto.GodzinaRozpoczecia,
            GodzinaZakonczenia = dto.GodzinaZakonczenia,
            DataOd = dto.DataOd,
            DataDo = dto.DataDo
        };

    private static RegulaGrafikuPracyDto MapToDto(RegulaGrafikuPracy rule) =>
        new()
        {
            Id = rule.Id,
            PracownikId = rule.PracownikId,
            DzienTygodnia = rule.DzienTygodnia,
            GodzinaRozpoczecia = rule.GodzinaRozpoczecia,
            GodzinaZakonczenia = rule.GodzinaZakonczenia,
            DataOd = rule.DataOd,
            DataDo = rule.DataDo
        };
}
