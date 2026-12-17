using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class DzieckoDto
{
    public int Id { get; set; }
    [Required]
    public string Imie { get; set; } = null!;
    [Required]
    public string Nazwisko { get; set; } = null!;
    public DateOnly DataUrodzenia { get; set; }
    [MaxLength(11)]
    [RegularExpression(@"^\d{11}$", ErrorMessage = "PESEL musi składać się z dokładnie 11 cyfr.")]
    public string? Pesel { get; set; }
    public int? GrupaId { get; set; }
}
