using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class ZglosNieobecnoscRequest
{
    public int? PracownikId { get; set; }
    public int? ZastepcaId { get; set; }

    [Required]
    [MaxLength(1000)]
    public string Powod { get; set; } = null!;

    public DateOnly DataOd { get; set; }
    public DateOnly DataDo { get; set; }
}
