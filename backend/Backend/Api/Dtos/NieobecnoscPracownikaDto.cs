using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class NieobecnoscPracownikaDto
{
    public int Id { get; set; }
    public int PracownikId { get; set; }
    public int? ZastepcaId { get; set; }
    [Required]
    public string Powod { get; set; } = null!;
    public DateOnly DataOd { get; set; }
    public DateOnly DataDo { get; set; }
    public string Status { get; set; } = null!;
    public DateTimeOffset DataZgloszeniaUtc { get; set; }
    public DateTimeOffset? TerminOdpowiedziUtc { get; set; }
    public DateTimeOffset? DataDecyzjiUtc { get; set; }
    public string? UwagiDecyzji { get; set; }
    public IReadOnlyCollection<NieobecnoscZastepstwoDto> Zastepstwa { get; set; } =
        Array.Empty<NieobecnoscZastepstwoDto>();
}
