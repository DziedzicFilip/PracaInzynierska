using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class CreatePracownikRequest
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

    [Required]
    public string Rola { get; set; } = null!;

    [MaxLength(100)]
    public string? Stanowisko { get; set; }
}
