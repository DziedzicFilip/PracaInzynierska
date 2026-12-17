using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class RodzicDto
{
    public int Id { get; set; }
    public int UzytkownikId { get; set; }
    [Required]
    public string Imie { get; set; } = null!;
    [Required]
    public string Nazwisko { get; set; } = null!;
    [MaxLength(10)]
    [RegularExpression(@"^\d{4,10}$", ErrorMessage = "Kod PIN musi zawierać od 4 do 10 cyfr.")]
    public string? KodPinOdbior { get; set; }
    [MaxLength(20)]
    [RegularExpression(@"^[+\d\s\-()]{6,20}$", ErrorMessage = "Nieprawidłowy format numeru telefonu.")]
    public string? TelefonKontaktowy { get; set; }
}
