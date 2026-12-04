import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function localMonth(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function eventDate(event) {
  return String(event.dataWydarzenia || "").slice(0, 10);
}

export function CalendarModuleOverview({ recordsByResource, loading, failedCount }) {
  const [selectedMonth, setSelectedMonth] = useState(localMonth);
  const events = recordsByResource.wydarzenia || [];

  const monthEvents = useMemo(() => events
    .filter((event) => eventDate(event).slice(0, 7) === selectedMonth)
    .slice()
    .sort((a, b) => {
      const byDate = eventDate(a).localeCompare(eventDate(b));
      return byDate || String(a.godzinaRozpoczecia || "").localeCompare(String(b.godzinaRozpoczecia || ""));
    }), [events, selectedMonth]);

  const nextEvents = events
    .filter((event) => eventDate(event) >= localDate())
    .slice()
    .sort((a, b) => eventDate(a).localeCompare(eventDate(b)))
    .slice(0, 5);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Roczny plan i kalendarz</p>
          <h1>Kalendarz wydarzeń placówki</h1>
          <p className="page-subtitle">Terminy wydarzeń, spotkań i aktywności przedszkolnych.</p>
        </div>
        <Link className="button button-primary" to="/wydarzenia-kalendarza">Dodaj wydarzenie</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Rejestr wydarzeń jest niedostępny ({formatPolishCount(failedCount, "błąd", "błędy", "błędów")}). Dane mogą być niepełne.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie kalendarza">
        <article className="stat-card">
          <p className="stat-label">Wydarzenia w miesiącu</p>
          <p className="stat-value">{loading ? "…" : monthEvents.length}</p>
          <p className="stat-detail">w wybranym okresie</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Najbliższe terminy</p>
          <p className="stat-value">{loading ? "…" : nextEvents.length}</p>
          <p className="stat-detail">zaplanowane od dzisiaj</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Z osobą odpowiedzialną</p>
          <p className="stat-value">{loading ? "…" : monthEvents.filter((event) => event.pracownikOdpowiedzialnyId).length}</p>
          <p className="stat-detail">wydarzeń w miesiącu</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Plan całoroczny</p>
          <p className="stat-value">{loading ? "…" : events.length}</p>
          <p className="stat-detail">wszystkich wpisów w kalendarzu</p>
        </article>
      </section>

      <section className="panel calendar-month-panel rooms-date-panel" aria-label="Wybór miesiąca">
        <div>
          <h2>Plan wydarzeń</h2>
          <p>Wybierz miesiąc i przejrzyj zaplanowane wydarzenia.</p>
        </div>
        <label>
          <span>Miesiąc</span>
          <input type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value || localMonth())} />
        </label>
      </section>

      <div className="calendar-overview-grid">
        <section className="panel" aria-labelledby="calendar-events-title">
          <div className="panel-heading">
            <div>
              <h2 id="calendar-events-title">Wydarzenia w wybranym miesiącu</h2>
              <p>{monthEvents.length} zaplanowanych terminów</p>
            </div>
            <Link className="text-link" to="/wydarzenia-kalendarza">Zarządzaj kalendarzem →</Link>
          </div>
          {loading ? (
            <p className="empty-note" role="status">Pobieranie wydarzeń…</p>
          ) : monthEvents.length ? (
            <div className="calendar-event-list">
              {monthEvents.map((event) => (
                <article className="calendar-event" key={event.id}>
                  <time dateTime={`${eventDate(event)}${event.godzinaRozpoczecia ? `T${event.godzinaRozpoczecia}` : ""}`}>
                    <strong>{new Date(`${eventDate(event)}T00:00:00`).toLocaleDateString("pl-PL", { day: "2-digit" })}</strong>
                    <span>{new Date(`${eventDate(event)}T00:00:00`).toLocaleDateString("pl-PL", { month: "short" })}</span>
                  </time>
                  <div>
                    <h3>{event.nazwa}</h3>
                    <p>{event.godzinaRozpoczecia ? `${String(event.godzinaRozpoczecia).slice(0, 5)}${event.godzinaZakonczenia ? `–${String(event.godzinaZakonczenia).slice(0, 5)}` : ""} · ` : ""}{event.opis || "Wydarzenie placówki"}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-note">{failedCount ? "Wydarzenia są niedostępne bez połączenia z API." : "Brak wydarzeń w wybranym miesiącu."}</p>
          )}
        </section>

        <aside className="panel" aria-labelledby="calendar-upcoming-title">
          <div className="panel-heading">
            <div>
              <h2 id="calendar-upcoming-title">Nadchodzące</h2>
              <p>Najbliższe wydarzenia w placówce.</p>
            </div>
          </div>
          {nextEvents.length ? (
            <ul className="compact-list">
              {nextEvents.map((event) => (
                <li key={event.id}>
                  <span className="list-marker" aria-hidden="true">▦</span>
                  <span>
                    <strong>{event.nazwa}</strong>
                    <small>{new Date(`${eventDate(event)}T00:00:00`).toLocaleDateString("pl-PL")}{event.godzinaRozpoczecia ? ` · ${String(event.godzinaRozpoczecia).slice(0, 5)}` : ""}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="empty-note">{loading ? "Pobieranie wydarzeń…" : "Brak nadchodzących wydarzeń."}</p>}
        </aside>
      </div>
    </>
  );
}
