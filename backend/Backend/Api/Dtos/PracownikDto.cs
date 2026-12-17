using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class PracownikDto
{
    public int Id { get; set; }
    public int UzytkownikId { get; set; }
    [Required]
    public string Imie { get; set; } = null!;
    [Required]
    public string Nazwisko { get; set; } = null!;
    [MaxLength(100)]
    public string? Stanowisko { get; set; }
}
