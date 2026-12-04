namespace Api.Dtos;

public class ZastepstwoDoRozpatrzeniaDto
{
    public int Id { get; set; }
    public int NieobecnoscId { get; set; }
    public int PracownikZglaszajacyId { get; set; }
    public string Powod { get; set; } = null!;
    public DateOnly DataOd { get; set; }
    public DateOnly DataDo { get; set; }
    public DateTimeOffset? TerminOdpowiedziUtc { get; set; }
}
