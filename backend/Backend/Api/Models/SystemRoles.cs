namespace Api.Models;

public static class SystemRoles
{
    public const string Administrator = "Administrator";
    public const string SuperAdministrator = "SuperAdministrator";
    public const string Wychowawca = "Wychowawca";
    public const string Dyrektor = "Dyrektor";
    public const string Wicedyrektor = "Wicedyrektor";
    public const string PracownikKuchni = "PracownikKuchni";
    public const string PracownikTechniczny = "PracownikTechniczny";
    public const string PracownikSprzatajacy = "PracownikSprzatajacy";
    public const string Rodzic = "Rodzic";

    public static IReadOnlyCollection<string> EmployeeRoles { get; } =
        new[]
        {
            Wychowawca,
            Dyrektor,
            Wicedyrektor,
            PracownikKuchni,
            PracownikTechniczny,
            PracownikSprzatajacy
        };

    public static IReadOnlyCollection<string> All { get; } =
        new[]
        {
            SuperAdministrator,
            Administrator,
            Wychowawca,
            Dyrektor,
            Wicedyrektor,
            PracownikKuchni,
            PracownikTechniczny,
            PracownikSprzatajacy,
            Rodzic
        };
}
