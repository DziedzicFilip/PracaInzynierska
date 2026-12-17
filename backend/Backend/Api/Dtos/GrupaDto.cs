using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class GrupaDto
{
    public int Id { get; set; }
    [Required]
    public string Nazwa { get; set; } = null!;
    [Required]
    public string WiekDzieci { get; set; } = null!;
<<<<<<< Updated upstream
    public int WychowawcaId { get; set; }
=======
    [Range(1, 100)]
    public int? LimitMiejsc { get; set; }
>>>>>>> Stashed changes
    public int SalaId { get; set; }
}
