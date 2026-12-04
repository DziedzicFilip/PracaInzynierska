namespace Api.Models;

public static class NieobecnoscZastepstwoStatus
{
    public const string Oczekuje = "Oczekuje";
    public const string Przyjeto = "Przyjeto";
    public const string Odrzucono = "Odrzucono";
    public const string PrzypisanoBezZgody = "PrzypisanoBezZgody";
    public const string Anulowano = "Anulowano";
}

public class NieobecnoscZastepstwo
{
    public int Id { get; set; }
    public int NieobecnoscPracownikaId { get; set; }
    public NieobecnoscPracownika NieobecnoscPracownika { get; set; } = null!;
    public int PracownikId { get; set; }
    public Pracownik Pracownik { get; set; } = null!;
    public string Status { get; set; } = NieobecnoscZastepstwoStatus.Oczekuje;
    public DateTimeOffset? DataOdpowiedziUtc { get; set; }
}
