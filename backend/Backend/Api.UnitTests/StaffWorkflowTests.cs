using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Api.UnitTests;

public class StaffWorkflowTests
{
    [Test]
    public async Task Create_employee_creates_identity_account_and_selected_role()
    {
        using var provider = TestServiceProvider.Create();
        var dbContext = provider.GetRequiredService<ApplicationDbContext>();
        var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = provider.GetRequiredService<RoleManager<ApplicationRole>>();
        await roleManager.CreateAsync(new ApplicationRole { Name = SystemRoles.PracownikKuchni });

        var service = new PracownikService(dbContext, userManager, roleManager);
        var result = await service.CreateWithAccountAsync(new CreatePracownikRequest
        {
            Email = "kuchnia@example.local",
            UserName = "kuchnia",
            Password = "Password1!",
            Imie = "Anna",
            Nazwisko = "Kowalska",
            Rola = SystemRoles.PracownikKuchni
        });

        Assert.That(result.Errors, Is.Empty);
        Assert.That(result.Pracownik, Is.Not.Null);
        var user = await userManager.FindByEmailAsync("kuchnia@example.local");
        Assert.That(user, Is.Not.Null);
        Assert.That(result.Pracownik!.UzytkownikId, Is.EqualTo(user!.Id));
        Assert.That(await userManager.IsInRoleAsync(user, SystemRoles.PracownikKuchni), Is.True);
    }

    [Test]
    public async Task Group_can_have_multiple_employees_and_update_memberships()
    {
        using var provider = TestServiceProvider.Create();
        var dbContext = provider.GetRequiredService<ApplicationDbContext>();
        dbContext.Pracownicy.AddRange(
            new Pracownik { UzytkownikId = 101, Imie = "Ala", Nazwisko = "A" },
            new Pracownik { UzytkownikId = 102, Imie = "Ola", Nazwisko = "B" });
        dbContext.Sale.Add(new Sala { Nazwa = "Sala 1" });
        await dbContext.SaveChangesAsync();

        var service = new GrupaService(dbContext);
        var group = await service.CreateAsync(new GrupaDto
        {
            Nazwa = "Zuchy",
            WiekDzieci = "5-6",
            SalaId = 1,
            PracownikIds = new List<int> { 1, 2 }
        });

        Assert.That(group.PracownikIds, Is.EquivalentTo(new[] { 1, 2 }));

        await service.UpdateAsync(group.Id, new GrupaDto
        {
            Nazwa = group.Nazwa,
            WiekDzieci = group.WiekDzieci,
            SalaId = group.SalaId,
            PracownikIds = new List<int> { 2 }
        });

        var updated = await service.GetByIdAsync(group.Id);
        Assert.That(updated!.PracownikIds, Is.EqualTo(new[] { 2 }));

        await service.AddPracownikAsync(group.Id, 1);
        var duplicate = Assert.ThrowsAsync<InvalidOperationException>(async () =>
            await service.AddPracownikAsync(group.Id, 1));
        Assert.That(duplicate!.Message, Does.Contain("już przypisany"));
        await service.RemovePracownikAsync(group.Id, 2);

        var finalGroup = await service.GetByIdAsync(group.Id);
        Assert.That(finalGroup!.PracownikIds, Is.EqualTo(new[] { 1 }));
    }

    [Test]
    public async Task Dated_and_recurring_shifts_cannot_overlap()
    {
        using var provider = TestServiceProvider.Create();
        var dbContext = provider.GetRequiredService<ApplicationDbContext>();
        dbContext.Pracownicy.Add(new Pracownik
        {
            UzytkownikId = 101,
            Imie = "Ala",
            Nazwisko = "A"
        });
        await dbContext.SaveChangesAsync();

        var monday = new DateOnly(2026, 1, 5);
        var recurringService = new RegulaGrafikuPracyService(dbContext);
        await recurringService.CreateAsync(new RegulaGrafikuPracyDto
        {
            PracownikId = 1,
            DzienTygodnia = DayOfWeek.Monday,
            GodzinaRozpoczecia = new TimeOnly(9, 0),
            GodzinaZakonczenia = new TimeOnly(12, 0),
            DataOd = monday
        });

        var datedService = new GrafikPracyService(dbContext);
        var exception = Assert.ThrowsAsync<ArgumentException>(async () =>
            await datedService.CreateAsync(new GrafikPracyDto
            {
                PracownikId = 1,
                Data = monday,
                GodzinaRozpoczecia = new TimeOnly(11, 0),
                GodzinaZakonczenia = new TimeOnly(13, 0)
            }));

        Assert.That(exception!.Message, Does.Contain("cykliczną"));
    }

    [Test]
    public async Task Accepted_absence_replacement_appears_in_substitute_schedule()
    {
        using var provider = TestServiceProvider.Create();
        var dbContext = provider.GetRequiredService<ApplicationDbContext>();
        var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
        var absentUser = await CreateUserAsync(userManager, "teacher@example.local", "teacher");
        var substituteUser = await CreateUserAsync(userManager, "substitute@example.local", "substitute");
        dbContext.Pracownicy.AddRange(
            new Pracownik
            {
                UzytkownikId = absentUser.Id,
                Imie = "Ala",
                Nazwisko = "Nauczyciel"
            },
            new Pracownik
            {
                UzytkownikId = substituteUser.Id,
                Imie = "Ola",
                Nazwisko = "Zastepca"
            });
        await dbContext.SaveChangesAsync();

        var workDate = new DateOnly(2026, 1, 5);
        dbContext.GrafikPracy.Add(new GrafikPracy
        {
            PracownikId = 1,
            Data = workDate,
            GodzinaRozpoczecia = new TimeOnly(8, 0),
            GodzinaZakonczenia = new TimeOnly(14, 0)
        });
        await dbContext.SaveChangesAsync();

        var absenceService = new NieobecnoscPracownikaService(dbContext);
        var absence = await absenceService.SubmitAsync(
            absentUser.Id,
            new ZglosNieobecnoscRequest
            {
                Powod = "Nieobecność testowa",
                DataOd = workDate,
                DataDo = workDate
            });
        var approved = await absenceService.ApproveAsync(
            absence.Id,
            999,
            new AkceptujNieobecnoscRequest
            {
                KandydaciNaZastepce = new[] { 2 },
                TerminOdpowiedziUtc = DateTimeOffset.UtcNow.AddDays(1)
            });
        Assert.That(approved!.Status, Is.EqualTo(NieobecnoscPracownikaStatus.Zaakceptowana));

        var offers = await absenceService.GetMyOffersAsync(substituteUser.Id);
        Assert.That(offers, Has.Count.EqualTo(1));
        var coveredAbsence = await absenceService.RespondToSubstitutionAsync(
            absence.Id, substituteUser.Id, true);
        Assert.That(coveredAbsence!.ZastepcaId, Is.EqualTo(2));

        var scheduleService = new GrafikPracyService(dbContext);
        var datedConflict = Assert.ThrowsAsync<ArgumentException>(async () =>
            await scheduleService.CreateAsync(new GrafikPracyDto
            {
                PracownikId = 2,
                Data = workDate,
                GodzinaRozpoczecia = new TimeOnly(9, 0),
                GodzinaZakonczenia = new TimeOnly(10, 0)
            }));
        Assert.That(datedConflict!.Message, Does.Contain("przyjęte zastępstwo"));

        var recurringService = new RegulaGrafikuPracyService(dbContext);
        var recurringConflict = Assert.ThrowsAsync<ArgumentException>(async () =>
            await recurringService.CreateAsync(new RegulaGrafikuPracyDto
            {
                PracownikId = 2,
                DzienTygodnia = DayOfWeek.Monday,
                GodzinaRozpoczecia = new TimeOnly(9, 0),
                GodzinaZakonczenia = new TimeOnly(10, 0),
                DataOd = workDate
            }));
        Assert.That(recurringConflict!.Message, Does.Contain("przyjęte zastępstwo"));

        var substituteSchedule = await scheduleService.GetMyScheduleAsync(
            substituteUser.Id, workDate, workDate);
        Assert.That(substituteSchedule, Has.Some.Matches<GrafikPracyWidokDto>(
            entry => entry.CzyZastepstwo &&
                     entry.PracownikId == 2 &&
                     entry.NieobecnoscId == absence.Id));

        var absentSchedule = await scheduleService.GetMyScheduleAsync(
            absentUser.Id, workDate, workDate);
        Assert.That(absentSchedule, Has.Some.Matches<GrafikPracyWidokDto>(
            entry => entry.Typ == "Nieobecnosc" &&
                     entry.Status == NieobecnoscPracownikaStatus.Zaakceptowana));
    }

    [Test]
    public async Task Administrator_can_force_assign_after_candidate_deadline()
    {
        using var provider = TestServiceProvider.Create();
        var dbContext = provider.GetRequiredService<ApplicationDbContext>();
        var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
        var absentUser = await CreateUserAsync(userManager, "absent@example.local", "absent");
        var substituteUser = await CreateUserAsync(userManager, "forced@example.local", "forced");
        dbContext.Pracownicy.AddRange(
            new Pracownik
            {
                UzytkownikId = absentUser.Id,
                Imie = "Ala",
                Nazwisko = "Nauczyciel"
            },
            new Pracownik
            {
                UzytkownikId = substituteUser.Id,
                Imie = "Ola",
                Nazwisko = "Zastepca"
            });
        await dbContext.SaveChangesAsync();

        var date = new DateOnly(2026, 12, 7);
        var absenceService = new NieobecnoscPracownikaService(dbContext);
        var absence = await absenceService.SubmitAsync(
            absentUser.Id,
            new ZglosNieobecnoscRequest
            {
                Powod = "Nieobecność",
                DataOd = date,
                DataDo = date
            });
        await absenceService.ApproveAsync(
            absence.Id,
            999,
            new AkceptujNieobecnoscRequest
            {
                TerminOdpowiedziUtc = DateTimeOffset.UtcNow.AddMinutes(1)
            });
        var storedAbsence = await dbContext.NieobecnosciPracownikow.SingleAsync(
            item => item.Id == absence.Id);
        storedAbsence.TerminOdpowiedziUtc = DateTimeOffset.UtcNow.AddSeconds(-1);
        await dbContext.SaveChangesAsync();

        var result = await absenceService.ForceAssignSubstituteAsync(
            absence.Id, 999, 2);

        Assert.That(result!.ZastepcaId, Is.EqualTo(2));
        Assert.That(result.Zastepstwa.Single().Status,
            Is.EqualTo(NieobecnoscZastepstwoStatus.PrzypisanoBezZgody));
    }

    [Test]
    public async Task Candidate_cannot_accept_a_substitution_that_overlaps_their_schedule()
    {
        using var provider = TestServiceProvider.Create();
        var dbContext = provider.GetRequiredService<ApplicationDbContext>();
        var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
        var absentUser = await CreateUserAsync(userManager, "absent2@example.local", "absent2");
        var substituteUser = await CreateUserAsync(userManager, "busy@example.local", "busy");
        dbContext.Pracownicy.AddRange(
            new Pracownik
            {
                UzytkownikId = absentUser.Id,
                Imie = "Ala",
                Nazwisko = "Nauczyciel"
            },
            new Pracownik
            {
                UzytkownikId = substituteUser.Id,
                Imie = "Ola",
                Nazwisko = "Zastepca"
            });
        await dbContext.SaveChangesAsync();

        var date = new DateOnly(2026, 12, 7);
        dbContext.GrafikPracy.AddRange(
            new GrafikPracy
            {
                PracownikId = 1,
                Data = date,
                GodzinaRozpoczecia = new TimeOnly(8, 0),
                GodzinaZakonczenia = new TimeOnly(14, 0)
            },
            new GrafikPracy
            {
                PracownikId = 2,
                Data = date,
                GodzinaRozpoczecia = new TimeOnly(12, 0),
                GodzinaZakonczenia = new TimeOnly(16, 0)
            });
        await dbContext.SaveChangesAsync();

        var absenceService = new NieobecnoscPracownikaService(dbContext);
        var absence = await absenceService.SubmitAsync(
            absentUser.Id,
            new ZglosNieobecnoscRequest
            {
                Powod = "Nieobecność",
                DataOd = date,
                DataDo = date
            });
        await absenceService.ApproveAsync(
            absence.Id,
            999,
            new AkceptujNieobecnoscRequest
            {
                KandydaciNaZastepce = new[] { 2 },
                TerminOdpowiedziUtc = DateTimeOffset.UtcNow.AddDays(1)
            });

        var exception = Assert.ThrowsAsync<InvalidOperationException>(async () =>
            await absenceService.RespondToSubstitutionAsync(absence.Id, substituteUser.Id, true));

        Assert.That(exception!.Message, Does.Contain("nachodzącą"));
    }

    private static async Task<ApplicationUser> CreateUserAsync(
        UserManager<ApplicationUser> userManager,
        string email,
        string userName)
    {
        var user = new ApplicationUser { Email = email, UserName = userName };
        var result = await userManager.CreateAsync(user, "Password1!");
        Assert.That(result.Succeeded, Is.True,
            string.Join("; ", result.Errors.Select(error => error.Description)));
        return user;
    }
}
