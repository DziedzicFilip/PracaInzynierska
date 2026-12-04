using Api.Dtos;

namespace Api.Services.Interfaces;

public interface IRegulaGrafikuPracyService
{
    Task<IReadOnlyCollection<RegulaGrafikuPracyDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<RegulaGrafikuPracyDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<RegulaGrafikuPracyDto> CreateAsync(RegulaGrafikuPracyDto dto, CancellationToken cancellationToken = default);
    Task<bool> UpdateAsync(int id, RegulaGrafikuPracyDto dto, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default);
}
