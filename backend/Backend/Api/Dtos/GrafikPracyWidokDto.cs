namespace Api.Dtos;

public class GrafikPracyWidokDto
{
    public DateOnly Data { get; set; }
    public TimeOnly? GodzinaRozpoczecia { get; set; }
    public TimeOnly? GodzinaZakonczenia { get; set; }
    public int PracownikId { get; set; }
    public string Typ { get; set; } = null!;
    public string? Status { get; set; }
    public int? NieobecnoscId { get; set; }
    public bool CzyZastepstwo { get; set; }
}
