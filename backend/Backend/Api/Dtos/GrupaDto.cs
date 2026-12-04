using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class GrupaDto
{
    public int Id { get; set; }
    [Required]
    public string Nazwa { get; set; } = null!;
    [Required]
    public string WiekDzieci { get; set; } = null!;
    public int SalaId { get; set; }
    public List<int> PracownikIds { get; set; } = new();
}
