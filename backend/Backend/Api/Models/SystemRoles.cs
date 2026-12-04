namespace Api.Models;

public static class SystemRoles
{
    public const string Administrator = "Administrator";
    public const string SuperAdministrator = "SuperAdministrator";
    public const string Wychowawca = "Wychowawca";
    public const string Rodzic = "Rodzic";
    public const string PracownikTechniczny = "PracownikTechniczny";
    public const string PracownikKuchni = "PracownikKuchni";
    public const string PracownikSprzatajacy = "PracownikSprzatajacy";
    public const string Dyrektor = "Dyrektor";
    public const string Wicedyrektor = "Wicedyrektor";

    public static IReadOnlyCollection<string> All { get; } =
        new[]
        {
            SuperAdministrator,
            Administrator,
            Wychowawca,
            Rodzic,
            PracownikTechniczny,
            PracownikKuchni,
            PracownikSprzatajacy,
            Dyrektor,
            Wicedyrektor
        };

    public static IReadOnlyCollection<string> EmployeeRoles { get; } =
        new[]
        {
            Wychowawca,
            PracownikTechniczny,
            PracownikKuchni,
            PracownikSprzatajacy,
            Dyrektor,
            Wicedyrektor
        };

    public static IReadOnlyCollection<string> AbsenceApproverRoles { get; } =
        new[] { Administrator, SuperAdministrator, Dyrektor };
}
