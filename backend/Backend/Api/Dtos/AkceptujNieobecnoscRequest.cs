using System.ComponentModel.DataAnnotations;

namespace Api.Dtos;

public class AkceptujNieobecnoscRequest
{
    public IReadOnlyCollection<int>? KandydaciNaZastepce { get; set; } = Array.Empty<int>();
    public DateTimeOffset? TerminOdpowiedziUtc { get; set; }
}
