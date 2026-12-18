import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fullName(person) {
  return [person?.imie, person?.nazwisko].filter(Boolean).join(" ") || "Nieprzypisany pracownik";
}

function timeLabel(value) {
  return value ? String(value).slice(0, 5) : "";
}

function weekDays(dateValue) {
  const selected = new Date(`${dateValue}T00:00:00`);
  const monday = new Date(selected);
  monday.setDate(selected.getDate() - ((selected.getDay() + 6) % 7));
  return Array.from({ length: 5 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return {
      date: localDate(date),
      label: date.toLocaleDateString("pl-PL", { weekday: "short", day: "numeric" }),
    };
  });
}

function isActiveOnDate(absence, date) {
  return String(absence.dataOd || "").slice(0, 10) <= date &&
    String(absence.dataDo || "").slice(0, 10) >= date;
}

export function StaffModuleOverview({ recordsByResource, loading, failedCount }) {
  const [selectedDate, setSelectedDate] = useState(localDate);
  const staff = recordsByResource.pracownicy || [];
  const schedules = recordsByResource["grafik-pracy"] || [];
  const absences = recordsByResource.nieobecnosci || [];
  const overtime = recordsByResource.nadgodziny || [];
  const days = useMemo(() => weekDays(selectedDate), [selectedDate]);

  const summary = useMemo(() => {
    const today = localDate();
    const activeAbsences = absences.filter((absence) => isActiveOnDate(absence, today));
    const absentStaffIds = new Set(activeAbsences.map((absence) => String(absence.pracownikId)));
    const monthPrefix = selectedDate.slice(0, 7);
    const overtimeHours = overtime.reduce((total, entry) =>
      String(entry.data || "").slice(0, 7) === monthPrefix
        ? total + (Number(entry.iloscGodzin) || 0)
        : total,
    0);
    const todaysShifts = schedules.filter((shift) => String(shift.data || "").slice(0, 10) === today);
    const staffRows = staff
      .slice()
      .sort((a, b) => fullName(a).localeCompare(fullName(b), "pl"))
      .map((person) => ({
        person,
        shifts: days.map((day) => schedules.filter((shift) =>
          String(shift.pracownikId) === String(person.id) &&
          String(shift.data || "").slice(0, 10) === day.date,
        )),
        absences: days.map((day) => absences.filter((absence) =>
          String(absence.pracownikId) === String(person.id) &&
          isActiveOnDate(absence, day.date),
        )),
      }));
    return {
      activeAbsences,
      absentStaffIds,
      availableStaff: Math.max(staff.length - absentStaffIds.size, 0),
      overtimeHours,
      todaysShifts,
      staffRows,
    };
  }, [staff, schedules, absences, overtime, selectedDate, days]);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Kadry i grafik</p>
          <h1>Grafik pracy i zastępstwa</h1>
          <p className="page-subtitle">Tygodniowy harmonogram obsady oraz bieżące nieobecności personelu.</p>
        </div>
        <Link className="button button-primary" to="/grafik-pracy">Otwórz grafik pracy</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych kadrowych nie jest dostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Zestawienie może być niepełne.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie kadr">
        <article className="stat-card">
          <p className="stat-label">Obsada bieżąca</p>
          <p className="stat-value">{loading ? "…" : `${summary.availableStaff} / ${staff.length}`}</p>
          <p className="stat-detail">pracowników dostępnych dzisiaj</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Nieobecności dzisiaj</p>
          <p className="stat-value">{loading ? "…" : summary.activeAbsences.length}</p>
          <p className="stat-detail">zgłoszeń obejmujących dzisiejszy dzień</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Godziny ponadwymiarowe</p>
          <p className="stat-value">{loading ? "…" : `${summary.overtimeHours.toLocaleString("pl-PL")} h`}</p>
          <p className="stat-detail">w miesiącu wskazanym w filtrze</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Zaplanowane zmiany dziś</p>
          <p className="stat-value">{loading ? "…" : summary.todaysShifts.length}</p>
          <p className="stat-detail">wpisów w grafiku pracy</p>
        </article>
      </section>

      <section className="panel staff-week-panel" aria-labelledby="staff-week-title">
        <div className="panel-heading staff-week-heading">
          <div>
            <h2 id="staff-week-title">Harmonogram obsady</h2>
            <p>Tydzień roboczy od {new Date(`${days[0].date}T00:00:00`).toLocaleDateString("pl-PL")} do {new Date(`${days[4].date}T00:00:00`).toLocaleDateString("pl-PL")}.</p>
          </div>
          <label className="staff-week-picker">
            <span>Wybierz tydzień</span>
            <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value || localDate())} />
          </label>
        </div>
        {loading ? (
          <p className="empty-note" role="status">Pobieranie grafiku…</p>
        ) : summary.staffRows.length ? (
          <div className="table-scroll">
            <table className="data-table staff-week-table">
              <thead>
                <tr>
                  <th scope="col">Pracownik</th>
                  {days.map((day) => <th scope="col" key={day.date}>{day.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {summary.staffRows.map(({ person, shifts, absences: personAbsences }) => (
                  <tr key={person.id}>
                    <th scope="row">{fullName(person)}</th>
                    {days.map((day, index) => {
                      const absence = personAbsences[index][0];
                      return (
                        <td key={day.date}>
                          {absence ? (
                            <span className="staff-shift staff-shift-absence">{absence.powod || "Nieobecność"}</span>
                          ) : shifts[index].length ? (
                            shifts[index].map((shift) => (
                              <span className="staff-shift" key={shift.id}>
                                {timeLabel(shift.godzinaRozpoczecia)}–{timeLabel(shift.godzinaZakonczenia)}
                              </span>
                            ))
                          ) : <span className="staff-shift-empty">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-note">{failedCount ? "Grafik jest niedostępny bez połączenia z API." : "Brak pracowników do wyświetlenia."}</p>
        )}
      </section>

      <section className="panel staff-absence-panel" aria-labelledby="staff-absence-title">
        <div className="panel-heading">
          <div>
            <h2 id="staff-absence-title">Nieobecności wymagające zastępstwa</h2>
            <p>Zgłoszenia aktywne dzisiaj.</p>
          </div>
          <Link className="text-link" to="/nieobecnosci-pracownikow">Wszystkie nieobecności →</Link>
        </div>
        {summary.activeAbsences.length ? (
          <ul className="compact-list">
            {summary.activeAbsences.map((absence, index) => {
              const person = staff.find((item) => String(item.id) === String(absence.pracownikId));
              const substitute = staff.find((item) => String(item.id) === String(absence.zastepcaId));
              return (
                <li key={absence.id ?? `${absence.pracownikId}-${index}`}>
                  <span className="list-marker list-marker-alert" aria-hidden="true">!</span>
                  <span>
                    <strong>{fullName(person)}</strong>
                    <small>{absence.powod} · {absence.dataOd} – {absence.dataDo} · Zastępca: {fullName(substitute)}</small>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : <p className="empty-note">{loading ? "Pobieranie zgłoszeń…" : "Brak aktywnych nieobecności."}</p>}
      </section>
    </>
  );
}
