namespace Api.Models;

public class PracownikGrupa
{
    public int PracownikId { get; set; }
    public Pracownik Pracownik { get; set; } = null!;
    public int GrupaId { get; set; }
    public Grupa Grupa { get; set; } = null!;
}
