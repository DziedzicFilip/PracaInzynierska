using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class CreateRodzicRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = null!;

    [Required]
    [MaxLength(256)]
    public string UserName { get; set; } = null!;

    [Required]
    [MinLength(8)]
    public string Password { get; set; } = null!;

    [Required]
    [MaxLength(100)]
    public string Imie { get; set; } = null!;

    [Required]
    [MaxLength(100)]
    public string Nazwisko { get; set; } = null!;

    [MaxLength(10)]
    [RegularExpression(@"^\d{4,10}$", ErrorMessage = "Kod PIN musi zawierać od 4 do 10 cyfr.")]
    public string? KodPinOdbior { get; set; }

    [MaxLength(20)]
    [RegularExpression(@"^[+\d\s\-()]{6,20}$", ErrorMessage = "Nieprawidłowy format numeru telefonu.")]
    public string? TelefonKontaktowy { get; set; }
}
