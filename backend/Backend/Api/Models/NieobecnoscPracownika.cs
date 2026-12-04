namespace Api.Models;

public class NieobecnoscPracownika
{
    public int Id { get; set; }
    public int PracownikId { get; set; }
    public Pracownik Pracownik { get; set; } = null!;
    public int? ZastepcaId { get; set; }
    public Pracownik? Zastepca { get; set; }
    public string Powod { get; set; } = null!;
    public DateOnly DataOd { get; set; }
    public DateOnly DataDo { get; set; }
    public string Status { get; set; } = NieobecnoscPracownikaStatus.OczekujeNaAkceptacje;
    public DateTimeOffset DataZgloszeniaUtc { get; set; }
    public DateTimeOffset? TerminOdpowiedziUtc { get; set; }
    public DateTimeOffset? DataDecyzjiUtc { get; set; }
    public int? DecydentUzytkownikId { get; set; }
    public string? UwagiDecyzji { get; set; }
    public ICollection<NieobecnoscZastepstwo> Zastepstwa { get; set; } = new List<NieobecnoscZastepstwo>();
}

