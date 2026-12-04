using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class OdrzucNieobecnoscRequest
{
    [MaxLength(1000)]
    public string? Uwagi { get; set; }
}
