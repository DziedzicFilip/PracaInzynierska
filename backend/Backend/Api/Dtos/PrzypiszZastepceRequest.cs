using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class PrzypiszZastepceRequest
{
    [Range(1, int.MaxValue)]
    public int PracownikId { get; set; }
}
