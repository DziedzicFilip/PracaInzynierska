namespace Api.Models;

public class RegulaGrafikuPracy
{
    public int Id { get; set; }
    public int PracownikId { get; set; }
    public Pracownik Pracownik { get; set; } = null!;
    public DayOfWeek DzienTygodnia { get; set; }
    public TimeOnly GodzinaRozpoczecia { get; set; }
    public TimeOnly GodzinaZakonczenia { get; set; }
    public DateOnly DataOd { get; set; }
    public DateOnly? DataDo { get; set; }
}
