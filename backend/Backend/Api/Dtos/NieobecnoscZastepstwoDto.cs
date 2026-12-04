namespace Api.Dtos;

public class NieobecnoscZastepstwoDto
{
    public int Id { get; set; }
    public int PracownikId { get; set; }
    public string Status { get; set; } = null!;
    public DateTimeOffset? DataOdpowiedziUtc { get; set; }
}
