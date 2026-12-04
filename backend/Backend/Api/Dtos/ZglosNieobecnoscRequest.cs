using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class ZglosNieobecnoscRequest
{
    [Required]
    [MaxLength(1000)]
    public string Powod { get; set; } = null!;

    public DateOnly DataOd { get; set; }
    public DateOnly DataDo { get; set; }
}
