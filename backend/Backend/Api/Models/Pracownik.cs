namespace Api.Models;

public class Pracownik
{
    public int Id { get; set; }
    public int UzytkownikId { get; set; }
    public ApplicationUser Uzytkownik { get; set; } = null!;
    public string Imie { get; set; } = null!;
    public string Nazwisko { get; set; } = null!;
<<<<<<< Updated upstream
    public ICollection<Grupa> Grupy { get; set; } = new List<Grupa>();
=======
    public string? Stanowisko { get; set; }
    public ICollection<PracownikGrupa> Grupy { get; set; } = new List<PracownikGrupa>();
>>>>>>> Stashed changes
}

