using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using System.Data;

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
        var absences = await _dbContext.NieobecnosciPracownikow.AsNoTracking()
            .Include(absence => absence.Zastepstwa)
            .OrderBy(nieobecnoscPracownika => nieobecnoscPracownika.Id)
            .ToListAsync(cancellationToken);
        return absences.Select(MapToDto).ToArray();
    }

    public async Task<NieobecnoscPracownikaDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var absence = await _dbContext.NieobecnosciPracownikow.AsNoTracking()
            .Include(item => item.Zastepstwa)
            .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        return absence is null ? null : MapToDto(absence);
    }

    public async Task<IReadOnlyCollection<NieobecnoscPracownikaDto>> GetMineAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        var employeeId = await FindEmployeeIdAsync(userId, cancellationToken);
        var absences = await _dbContext.NieobecnosciPracownikow.AsNoTracking()
            .Include(absence => absence.Zastepstwa)
            .Where(absence => absence.PracownikId == employeeId)
            .OrderByDescending(absence => absence.DataOd)
            .ToListAsync(cancellationToken);
        return absences.Select(MapToDto).ToArray();
    }

    public async Task<NieobecnoscPracownikaDto?> GetMineByIdAsync(
        int id,
        int userId,
        CancellationToken cancellationToken = default)
    {
        var employeeId = await FindEmployeeIdAsync(userId, cancellationToken);
        var absence = await _dbContext.NieobecnosciPracownikow.AsNoTracking()
            .Include(item => item.Zastepstwa)
            .FirstOrDefaultAsync(
                item => item.Id == id && item.PracownikId == employeeId,
                cancellationToken);
        return absence is null ? null : MapToDto(absence);
    }

    public async Task<IReadOnlyCollection<ZastepstwoDoRozpatrzeniaDto>> GetMyOffersAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        var employeeId = await FindEmployeeIdAsync(userId, cancellationToken);
        return await _dbContext.NieobecnosciZastepstwa.AsNoTracking()
            .Where(offer => offer.PracownikId == employeeId &&
                            offer.Status == NieobecnoscZastepstwoStatus.Oczekuje &&
                            offer.NieobecnoscPracownika.Status == NieobecnoscPracownikaStatus.Zaakceptowana &&
                            offer.NieobecnoscPracownika.TerminOdpowiedziUtc > DateTimeOffset.UtcNow)
            .OrderBy(offer => offer.NieobecnoscPracownika.DataOd)
            .Select(offer => new ZastepstwoDoRozpatrzeniaDto
            {
                Id = offer.Id,
                NieobecnoscId = offer.NieobecnoscPracownikaId,
                PracownikZglaszajacyId = offer.NieobecnoscPracownika.PracownikId,
                Powod = offer.NieobecnoscPracownika.Powod,
                DataOd = offer.NieobecnoscPracownika.DataOd,
                DataDo = offer.NieobecnoscPracownika.DataDo,
                TerminOdpowiedziUtc = offer.NieobecnoscPracownika.TerminOdpowiedziUtc
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<NieobecnoscPracownikaDto> SubmitAsync(
        int userId,
        ZglosNieobecnoscRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateDateRange(request.DataOd, request.DataDo);
        var employeeId = await FindEmployeeIdAsync(userId, cancellationToken);
        var absence = new NieobecnoscPracownika
        {
            PracownikId = employeeId,
            Powod = request.Powod.Trim(),
            DataOd = request.DataOd,
            DataDo = request.DataDo,
            Status = NieobecnoscPracownikaStatus.OczekujeNaAkceptacje,
            DataZgloszeniaUtc = DateTimeOffset.UtcNow
        };
        _dbContext.NieobecnosciPracownikow.Add(absence);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return MapToDto(absence);
    }

    public async Task<NieobecnoscPracownikaDto?> ApproveAsync(
        int id,
        int approverUserId,
        AkceptujNieobecnoscRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var absence = await LoadForWorkflowAsync(id, cancellationToken);
        if (absence is null)
        {
            return null;
        }

        if (absence.Status != NieobecnoscPracownikaStatus.OczekujeNaAkceptacje)
        {
            throw new InvalidOperationException("Można zaakceptować tylko oczekujące zgłoszenie.");
        }

        var requestedCandidates = request.KandydaciNaZastepce ?? Array.Empty<int>();
        var candidateIds = requestedCandidates.Distinct().ToArray();
        if (candidateIds.Length != requestedCandidates.Count)
        {
            throw new ArgumentException("Identyfikatory kandydatów nie mogą się powtarzać.");
        }

        if (candidateIds.Contains(absence.PracownikId))
        {
            throw new ArgumentException("Osoba zgłaszająca nie może być swoim zastępcą.");
        }

        var candidatesExist = await _dbContext.Pracownicy
            .CountAsync(employee => candidateIds.Contains(employee.Id), cancellationToken);
        if (candidatesExist != candidateIds.Length)
        {
            throw new ArgumentException("Co najmniej jeden kandydat na zastępstwo nie istnieje.");
        }

        if (!request.TerminOdpowiedziUtc.HasValue)
        {
            throw new ArgumentException("Należy określić termin odpowiedzi na zgłoszenie.");
        }

        var now = DateTimeOffset.UtcNow;
        if (request.TerminOdpowiedziUtc.Value <= now)
        {
            throw new ArgumentException("Termin odpowiedzi musi być w przyszłości.");
        }

        absence.Status = NieobecnoscPracownikaStatus.Zaakceptowana;
        absence.DataDecyzjiUtc = now;
        absence.DecydentUzytkownikId = approverUserId;
        absence.TerminOdpowiedziUtc = request.TerminOdpowiedziUtc;
        foreach (var candidateId in candidateIds)
        {
            absence.Zastepstwa.Add(new NieobecnoscZastepstwo
            {
                PracownikId = candidateId,
                Status = NieobecnoscZastepstwoStatus.Oczekuje
            });
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return MapToDto(absence);
    }

    public async Task<NieobecnoscPracownikaDto?> RejectAsync(
        int id,
        int approverUserId,
        string? notes,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var absence = await LoadForWorkflowAsync(id, cancellationToken);
        if (absence is null)
        {
            return null;
        }

        var isPending = absence.Status == NieobecnoscPracownikaStatus.OczekujeNaAkceptacje;
        var deadlineExpired = absence.TerminOdpowiedziUtc.HasValue &&
                              absence.TerminOdpowiedziUtc.Value <= DateTimeOffset.UtcNow;
        var isUncoveredAndExpired =
            absence.Status == NieobecnoscPracownikaStatus.Zaakceptowana &&
            absence.ZastepcaId is null &&
            deadlineExpired;
        if (!isPending && !isUncoveredAndExpired)
        {
            throw new InvalidOperationException(
                "Zgłoszenie można odrzucić przed akceptacją albo po upływie terminu na znalezienie zastępcy.");
        }

        absence.Status = NieobecnoscPracownikaStatus.Odrzucona;
        absence.DataDecyzjiUtc = DateTimeOffset.UtcNow;
        absence.DecydentUzytkownikId = approverUserId;
        absence.UwagiDecyzji = notes?.Trim();
        CancelPendingOffers(absence);
        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return MapToDto(absence);
    }

    public async Task<NieobecnoscPracownikaDto?> RespondToSubstitutionAsync(
        int absenceId,
        int userId,
        bool accepts,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var employeeId = await FindEmployeeIdAsync(userId, cancellationToken);
        var absence = await LoadForWorkflowAsync(absenceId, cancellationToken);
        if (absence is null)
        {
            return null;
        }

        if (absence.Status != NieobecnoscPracownikaStatus.Zaakceptowana ||
            absence.TerminOdpowiedziUtc is null ||
            absence.TerminOdpowiedziUtc <= DateTimeOffset.UtcNow)
        {
            throw new InvalidOperationException("Termin przyjęcia zastępstwa minął lub zgłoszenie nie jest aktywne.");
        }

        if (accepts && absence.ZastepcaId.HasValue)
        {
            throw new InvalidOperationException("Zastępstwo zostało już przyjęte przez inną osobę.");
        }

        var offer = absence.Zastepstwa
            .FirstOrDefault(item => item.PracownikId == employeeId);
        if (offer is null || offer.Status != NieobecnoscZastepstwoStatus.Oczekuje)
        {
            return null;
        }

        offer.DataOdpowiedziUtc = DateTimeOffset.UtcNow;
        if (accepts)
        {
            await EnsureNoScheduleConflictAsync(
                absence.PracownikId,
                employeeId,
                absence.DataOd,
                absence.DataDo,
                cancellationToken);
            offer.Status = NieobecnoscZastepstwoStatus.Przyjeto;
            absence.ZastepcaId = employeeId;
            CancelPendingOffers(absence, offer.Id);
        }
        else
        {
            offer.Status = NieobecnoscZastepstwoStatus.Odrzucono;
        }

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return MapToDto(absence);
    }

    public async Task<NieobecnoscPracownikaDto?> ForceAssignSubstituteAsync(
        int id,
        int approverUserId,
        int substituteEmployeeId,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = _dbContext.Database.IsRelational()
            ? await _dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken)
            : null;
        var absence = await LoadForWorkflowAsync(id, cancellationToken);
        if (absence is null)
        {
            return null;
        }

        if (absence.Status != NieobecnoscPracownikaStatus.Zaakceptowana ||
            absence.ZastepcaId.HasValue ||
            absence.TerminOdpowiedziUtc is null ||
            absence.TerminOdpowiedziUtc > DateTimeOffset.UtcNow)
        {
            throw new InvalidOperationException(
                "Zastępcę bez jego akceptacji można przypisać po terminie dla zaakceptowanej nieobecności bez zastępcy.");
        }

        if (substituteEmployeeId == absence.PracownikId ||
            !await _dbContext.Pracownicy.AnyAsync(
                employee => employee.Id == substituteEmployeeId,
                cancellationToken))
        {
            throw new ArgumentException("Wybrany pracownik nie może być zastępcą.");
        }

        await EnsureNoScheduleConflictAsync(
            absence.PracownikId,
            substituteEmployeeId,
            absence.DataOd,
            absence.DataDo,
            cancellationToken);

        var offer = absence.Zastepstwa.FirstOrDefault(item => item.PracownikId == substituteEmployeeId);
        if (offer is null)
        {
            offer = new NieobecnoscZastepstwo
            {
                PracownikId = substituteEmployeeId
            };
            absence.Zastepstwa.Add(offer);
        }

        offer.Status = NieobecnoscZastepstwoStatus.PrzypisanoBezZgody;
        offer.DataOdpowiedziUtc = DateTimeOffset.UtcNow;
        absence.ZastepcaId = substituteEmployeeId;
        absence.DecydentUzytkownikId = approverUserId;
        CancelPendingOffers(absence, offer.Id);

        await _dbContext.SaveChangesAsync(cancellationToken);
        if (transaction is not null)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return MapToDto(absence);
    }

    public async Task<bool> UpdateAsync(int id, NieobecnoscPracownikaDto dto, CancellationToken cancellationToken = default)
    {
        ValidateDateRange(dto.DataOd, dto.DataDo);
        var entity = await _dbContext.NieobecnosciPracownikow.FirstOrDefaultAsync(nieobecnoscPracownika => nieobecnoscPracownika.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        if (entity.Status != NieobecnoscPracownikaStatus.OczekujeNaAkceptacje)
        {
            throw new InvalidOperationException("Po rozpatrzeniu zgłoszenia nie można go edytować.");
        }

        entity.Powod = dto.Powod.Trim();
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

        if (entity.Status != NieobecnoscPracownikaStatus.OczekujeNaAkceptacje)
        {
            throw new InvalidOperationException("Rozpatrzone zgłoszenie nie może zostać usunięte.");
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
            DataDo = entity.DataDo,
            Status = entity.Status,
            DataZgloszeniaUtc = entity.DataZgloszeniaUtc,
            TerminOdpowiedziUtc = entity.TerminOdpowiedziUtc,
            DataDecyzjiUtc = entity.DataDecyzjiUtc,
            UwagiDecyzji = entity.UwagiDecyzji,
            Zastepstwa = entity.Zastepstwa
                .Select(offer => new NieobecnoscZastepstwoDto
                {
                    Id = offer.Id,
                    PracownikId = offer.PracownikId,
                    Status = offer.Status,
                    DataOdpowiedziUtc = offer.DataOdpowiedziUtc
                })
                .ToArray()
        };
    }

    private async Task<NieobecnoscPracownika?> LoadForWorkflowAsync(
        int id,
        CancellationToken cancellationToken)
    {
        return await _dbContext.NieobecnosciPracownikow
            .Include(absence => absence.Zastepstwa)
            .FirstOrDefaultAsync(absence => absence.Id == id, cancellationToken);
    }

    private async Task<int> FindEmployeeIdAsync(int userId, CancellationToken cancellationToken)
    {
        var employeeId = await _dbContext.Pracownicy
            .Where(employee => employee.UzytkownikId == userId)
            .Select(employee => (int?)employee.Id)
            .FirstOrDefaultAsync(cancellationToken);
        return employeeId ?? throw new InvalidOperationException("Konto nie jest powiązane z pracownikiem.");
    }

    private async Task EnsureNoScheduleConflictAsync(
        int absentEmployeeId,
        int substituteEmployeeId,
        DateOnly dateFrom,
        DateOnly dateTo,
        CancellationToken cancellationToken)
    {
        var absentShifts = await _dbContext.GrafikPracy
            .Where(shift => shift.PracownikId == absentEmployeeId &&
                            shift.Data >= dateFrom &&
                            shift.Data <= dateTo)
            .ToListAsync(cancellationToken);
        var substituteShifts = await _dbContext.GrafikPracy
            .Where(shift => shift.PracownikId == substituteEmployeeId &&
                            shift.Data >= dateFrom &&
                            shift.Data <= dateTo)
            .ToListAsync(cancellationToken);
        if (absentShifts.Any(absent => substituteShifts.Any(substitute =>
                absent.Data == substitute.Data &&
                GrafikPracyRules.TimesOverlap(
                    absent.GodzinaRozpoczecia,
                    absent.GodzinaZakonczenia,
                    substitute.GodzinaRozpoczecia,
                    substitute.GodzinaZakonczenia))))
        {
            throw new InvalidOperationException(
                "Zastępca ma już zaplanowaną zmianę nachodzącą na zastępstwo.");
        }

        var absentRules = await _dbContext.RegulyGrafikuPracy
            .Where(rule => rule.PracownikId == absentEmployeeId &&
                           rule.DataOd <= dateTo &&
                           (!rule.DataDo.HasValue || rule.DataDo.Value >= dateFrom))
            .ToListAsync(cancellationToken);
        var substituteRules = await _dbContext.RegulyGrafikuPracy
            .Where(rule => rule.PracownikId == substituteEmployeeId &&
                           rule.DataOd <= dateTo &&
                           (!rule.DataDo.HasValue || rule.DataDo.Value >= dateFrom))
            .ToListAsync(cancellationToken);

        if (absentRules.Any(absent => substituteRules.Any(substitute =>
                GrafikPracyRules.RulesCanOverlapOnSameDay(absent, substitute) &&
                GrafikPracyRules.TimesOverlap(
                    absent.GodzinaRozpoczecia,
                    absent.GodzinaZakonczenia,
                    substitute.GodzinaRozpoczecia,
                    substitute.GodzinaZakonczenia))))
        {
            throw new InvalidOperationException(
                "Zastępca ma już regułę cykliczną nachodzącą na zastępstwo.");
        }

        if (absentShifts.Any(absent => substituteRules.Any(rule =>
                GrafikPracyRules.RuleAppliesOn(rule, absent.Data) &&
                GrafikPracyRules.TimesOverlap(
                    absent.GodzinaRozpoczecia,
                    absent.GodzinaZakonczenia,
                    rule.GodzinaRozpoczecia,
                    rule.GodzinaZakonczenia))) ||
            substituteShifts.Any(substitute => absentRules.Any(rule =>
                GrafikPracyRules.RuleAppliesOn(rule, substitute.Data) &&
                GrafikPracyRules.TimesOverlap(
                    substitute.GodzinaRozpoczecia,
                    substitute.GodzinaZakonczenia,
                    rule.GodzinaRozpoczecia,
                    rule.GodzinaZakonczenia))))
        {
            throw new InvalidOperationException(
                "Zastępca ma już zaplanowaną zmianę nachodzącą na regułę cykliczną.");
        }
    }

    private static void CancelPendingOffers(NieobecnoscPracownika absence, int? exceptOfferId = null)
    {
        foreach (var offer in absence.Zastepstwa.Where(offer =>
                     offer.Status == NieobecnoscZastepstwoStatus.Oczekuje &&
                     (!exceptOfferId.HasValue || offer.Id != exceptOfferId.Value)))
        {
            offer.Status = NieobecnoscZastepstwoStatus.Anulowano;
        }
    }

    private static void ValidateDateRange(DateOnly dateFrom, DateOnly dateTo)
    {
        if (dateTo < dateFrom)
        {
            throw new ArgumentException("Data końcowa nie może poprzedzać daty początkowej.");
        }
    }
}
