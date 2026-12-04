using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Api.Dtos;

public class RegulaGrafikuPracyDto
{
    public int Id { get; set; }
    [Range(1, int.MaxValue)]
    public int PracownikId { get; set; }
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public DayOfWeek DzienTygodnia { get; set; }
    public TimeOnly GodzinaRozpoczecia { get; set; }
    public TimeOnly GodzinaZakonczenia { get; set; }
    public DateOnly DataOd { get; set; }
    public DateOnly? DataDo { get; set; }
}
