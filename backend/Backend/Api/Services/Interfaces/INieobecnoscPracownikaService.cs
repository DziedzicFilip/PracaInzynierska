using Api.Dtos;

namespace Api.Services.Interfaces;

public interface INieobecnoscPracownikaService
{
    Task<IReadOnlyCollection<NieobecnoscPracownikaDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<NieobecnoscPracownikaDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<NieobecnoscPracownikaDto>> GetMineAsync(
        int userId,
        CancellationToken cancellationToken = default);
    Task<NieobecnoscPracownikaDto?> GetMineByIdAsync(
        int id,
        int userId,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyCollection<ZastepstwoDoRozpatrzeniaDto>> GetMyOffersAsync(
        int userId,
        CancellationToken cancellationToken = default);
    Task<NieobecnoscPracownikaDto> SubmitAsync(
        int userId,
        ZglosNieobecnoscRequest request,
        CancellationToken cancellationToken = default);
    Task<NieobecnoscPracownikaDto?> ApproveAsync(
        int id,
        int approverUserId,
        AkceptujNieobecnoscRequest request,
        CancellationToken cancellationToken = default);
    Task<NieobecnoscPracownikaDto?> RejectAsync(
        int id,
        int approverUserId,
        string? notes,
        CancellationToken cancellationToken = default);
    Task<NieobecnoscPracownikaDto?> RespondToSubstitutionAsync(
        int absenceId,
        int userId,
        bool accepts,
        CancellationToken cancellationToken = default);
    Task<NieobecnoscPracownikaDto?> ForceAssignSubstituteAsync(
        int id,
        int approverUserId,
        int substituteEmployeeId,
        CancellationToken cancellationToken = default);
    Task<bool> UpdateAsync(int id, NieobecnoscPracownikaDto dto, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default);
}
