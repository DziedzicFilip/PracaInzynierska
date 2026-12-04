import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

const weekdays = [
  "Niedziela",
  "Poniedziałek",
  "Wtorek",
  "Środa",
  "Czwartek",
  "Piątek",
  "Sobota",
];

function timeLabel(value) {
  return value ? String(value).slice(0, 5) : "—";
}

function currentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function TeachingModuleOverview({ recordsByResource, loading, failedCount }) {
  const [selectedWeekday, setSelectedWeekday] = useState(String(new Date().getDay()));
  const lessons = recordsByResource.zajecia || [];
  const plans = recordsByResource["plany-zajec"] || [];
  const dailyPlans = recordsByResource["plany-dnia"] || [];
  const journals = recordsByResource.dzienniki || [];
  const observations = recordsByResource["karty-obserwacji"] || [];
  const groups = recordsByResource.grupy || [];
  const rooms = recordsByResource.sale || [];
  const staff = recordsByResource.pracownicy || [];

  const summary = useMemo(() => {
    const lessonsById = new Map(lessons.map((lesson) => [String(lesson.id), lesson]));
    const groupsById = new Map(groups.map((group) => [String(group.id), group]));
    const roomsById = new Map(rooms.map((room) => [String(room.id), room]));
    const staffById = new Map(staff.map((person) => [String(person.id), person]));
    const dayPlans = plans
      .filter((plan) => String(plan.dzienTygodnia) === selectedWeekday)
      .slice()
      .sort((a, b) => timeLabel(a.czasRozpoczecia).localeCompare(timeLabel(b.czasRozpoczecia)))
      .map((plan) => ({
        ...plan,
        lesson: lessonsById.get(String(plan.zajecieId)),
        group: groupsById.get(String(plan.grupaId)),
        room: roomsById.get(String(plan.salaId)),
        teacher: staffById.get(String(plan.pracownikId)),
      }));
    const dayActivities = dailyPlans
      .slice()
      .sort((a, b) => timeLabel(a.godzinaOd).localeCompare(timeLabel(b.godzinaOd)));
    const latestJournals = journals
      .slice()
      .sort((a, b) => String(b.data || "").localeCompare(String(a.data || "")))
      .slice(0, 5)
      .map((entry) => ({ ...entry, group: groupsById.get(String(entry.grupaId)) }));
    return { dayPlans, dayActivities, latestJournals, groupsById };
  }, [lessons, plans, dailyPlans, journals, groups, rooms, staff, selectedWeekday]);

  const month = currentMonth();
  const currentMonthJournals = journals.filter((entry) => String(entry.data || "").slice(0, 7) === month).length;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Dziennik i dydaktyka</p>
          <h1>Plan zajęć i dokumentacja</h1>
          <p className="page-subtitle">Harmonogram aktywności, ramowy plan dnia i wpisy w dziennikach.</p>
        </div>
        <Link className="button button-primary" to="/dzienniki-zajec">Otwórz dziennik</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych dydaktycznych jest niedostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Harmonogram może być niepełny.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie dydaktyki">
        <article className="stat-card">
          <p className="stat-label">Rodzaje zajęć</p>
          <p className="stat-value">{loading ? "…" : lessons.length}</p>
          <p className="stat-detail">w katalogu aktywności</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Zaplanowane bloki</p>
          <p className="stat-value">{loading ? "…" : plans.length}</p>
          <p className="stat-detail">w tygodniowym harmonogramie</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Wpisy w dzienniku</p>
          <p className="stat-value">{loading ? "…" : currentMonthJournals}</p>
          <p className="stat-detail">w bieżącym miesiącu</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Obserwacje</p>
          <p className="stat-value">{loading ? "…" : observations.length}</p>
          <p className="stat-detail">kart w dokumentacji</p>
        </article>
      </section>

      <section className="panel teaching-day-picker rooms-date-panel" aria-label="Wybór dnia tygodnia">
        <div>
          <h2>Harmonogram tygodniowy</h2>
          <p>Wybierz dzień, aby zobaczyć zaplanowane zajęcia.</p>
        </div>
        <label>
          <span>Dzień tygodnia</span>
          <select value={selectedWeekday} onChange={(event) => setSelectedWeekday(event.target.value)}>
            {weekdays.map((weekday, index) => <option value={index} key={weekday}>{weekday}</option>)}
          </select>
        </label>
      </section>

      <div className="teaching-overview-grid">
        <section className="panel" aria-labelledby="teaching-schedule-title">
          <div className="panel-heading">
            <div>
              <h2 id="teaching-schedule-title">Zajęcia — {weekdays[Number(selectedWeekday)]}</h2>
              <p>Godziny, grupy i przypisane sale.</p>
            </div>
            <Link className="text-link" to="/plany-zajec">Pełny harmonogram →</Link>
          </div>
          {loading ? (
            <p className="empty-note" role="status">Pobieranie harmonogramu…</p>
          ) : summary.dayPlans.length ? (
            <div className="teaching-schedule-list">
              {summary.dayPlans.map((plan) => (
                <article className="teaching-schedule-item" key={plan.id}>
                  <time>{timeLabel(plan.czasRozpoczecia)}–{timeLabel(plan.czasZakonczenia)}</time>
                  <div>
                    <h3>{plan.lesson?.nazwa || "Zajęcia"}</h3>
                    <p>{plan.group?.nazwa || "Grupa nieprzypisana"} · {plan.room?.nazwa || "Sala nieprzypisana"} · {plan.teacher ? `${plan.teacher.imie} ${plan.teacher.nazwisko}` : "Prowadzący nieprzypisany"}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="empty-note">{failedCount ? "Harmonogram jest niedostępny bez połączenia z API." : "Brak zajęć zaplanowanych na ten dzień."}</p>}
        </section>

        <section className="panel" aria-labelledby="teaching-daily-plan-title">
          <div className="panel-heading">
            <div>
              <h2 id="teaching-daily-plan-title">Ramowy plan dnia</h2>
              <p>Aktywności wpisane dla grup.</p>
            </div>
            <Link className="text-link" to="/plany-dnia-grupy">Zarządzaj planem →</Link>
          </div>
          {summary.dayActivities.length ? (
            <ul className="compact-list">
              {summary.dayActivities.slice(0, 6).map((activity) => (
                <li key={activity.id}>
                  <span className="list-marker" aria-hidden="true">◷</span>
                  <span>
                    <strong>{timeLabel(activity.godzinaOd)}–{timeLabel(activity.godzinaDo)} · {activity.czynnosc}</strong>
                    <small>{summary.groupsById.get(String(activity.grupaId))?.nazwa || "Grupa"}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="empty-note">{loading ? "Pobieranie planu dnia…" : "Brak aktywności w ramowym planie dnia."}</p>}
        </section>
      </div>

      <section className="panel teaching-journal-panel" aria-labelledby="teaching-journal-title">
        <div className="panel-heading">
          <div>
            <h2 id="teaching-journal-title">Ostatnie wpisy w dzienniku</h2>
            <p>Tematy zajęć zapisane w grupach.</p>
          </div>
          <Link className="text-link" to="/dzienniki-zajec">Wszystkie wpisy →</Link>
        </div>
        {summary.latestJournals.length ? (
          <ul className="compact-list">
            {summary.latestJournals.map((entry) => (
              <li key={entry.id}>
                <span className="list-marker" aria-hidden="true">▤</span>
                <span>
                  <strong>{entry.temat}</strong>
                  <small>{entry.group?.nazwa || "Grupa"} · {String(entry.data || "").slice(0, 10)}</small>
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="empty-note">{loading ? "Pobieranie dzienników…" : "Brak wpisów w dziennikach."}</p>}
      </section>
    </>
  );
}
