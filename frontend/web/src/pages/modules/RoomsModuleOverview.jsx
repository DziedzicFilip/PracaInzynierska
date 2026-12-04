import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function timeLabel(value) {
  return value ? String(value).slice(0, 5) : "—";
}

function reservationTime(reservation) {
  return `${timeLabel(reservation.godzinaOd)}–${timeLabel(reservation.godzinaDo)}`;
}

export function RoomsModuleOverview({ recordsByResource, loading, failedCount }) {
  const [selectedDate, setSelectedDate] = useState(localDate);
  const rooms = recordsByResource.sale || [];
  const reservations = recordsByResource["rezerwacje-sal"] || [];

  const summary = useMemo(() => {
    const roomsById = new Map(rooms.map((room) => [String(room.id), room]));
    const reservationsForDate = reservations
      .filter((reservation) => String(reservation.dataRezerwacji || "").slice(0, 10) === selectedDate)
      .slice()
      .sort((a, b) => timeLabel(a.godzinaOd).localeCompare(timeLabel(b.godzinaOd)));
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const occupiedRoomIds = new Set(
      reservations
        .filter((reservation) => String(reservation.dataRezerwacji || "").slice(0, 10) === localDate())
          .filter((reservation) =>
            timeLabel(reservation.godzinaOd) <= currentTime &&
            timeLabel(reservation.godzinaDo) > currentTime,
          )
          .map((reservation) => String(reservation.salaId))
    );
    return {
      roomsById,
      reservationsForDate,
      occupiedRoomIds,
      upcomingReservations: reservations.filter((reservation) =>
        String(reservation.dataRezerwacji || "").slice(0, 10) >= localDate(),
      ).length,
    };
  }, [rooms, reservations, selectedDate]);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Sale i harmonogram</p>
          <h1>Obłożenie i rezerwacje sal</h1>
          <p className="page-subtitle">Sprawdź dostępność przestrzeni i dzienny harmonogram rezerwacji.</p>
        </div>
        <Link className="button button-primary" to="/rezerwacje-sal">Zarezerwuj salę</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych o salach nie jest dostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Harmonogram może być niepełny.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie obłożenia sal">
        <article className="stat-card">
          <p className="stat-label">Sale w placówce</p>
          <p className="stat-value">{loading ? "…" : rooms.length}</p>
          <p className="stat-detail">zarejestrowanych przestrzeni</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Rezerwacje w wybranym dniu</p>
          <p className="stat-value">{loading ? "…" : summary.reservationsForDate.length}</p>
          <p className="stat-detail">wpisów w harmonogramie</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Aktualnie zajęte</p>
          <p className="stat-value">{loading ? "…" : summary.occupiedRoomIds.size}</p>
          <p className="stat-detail">sale zajęte w bieżącym przedziale czasu</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Nadchodzące rezerwacje</p>
          <p className="stat-value">{loading ? "…" : summary.upcomingReservations}</p>
          <p className="stat-detail">od dzisiaj wzwyż</p>
        </article>
      </section>

      <section className="panel rooms-date-panel" aria-label="Wybór dnia harmonogramu">
        <div>
          <h2>Plan wykorzystania sal</h2>
          <p>Wybierz dzień, aby zobaczyć rezerwacje i dostępne przestrzenie.</p>
        </div>
        <label>
          <span>Dzień</span>
          <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value || localDate())} />
        </label>
      </section>

      <div className="rooms-overview-grid">
        <section className="panel" aria-labelledby="rooms-occupancy-title">
          <div className="panel-heading">
            <div>
              <h2 id="rooms-occupancy-title">Dostępność przestrzeni</h2>
              <p>Status sal dla wybranego dnia.</p>
            </div>
            <Link className="text-link" to="/sale">Zarządzaj salami →</Link>
          </div>
          {loading ? (
            <p className="empty-note" role="status">Pobieranie listy sal…</p>
          ) : rooms.length ? (
            <div className="rooms-availability-list">
              {rooms.map((room) => {
                const roomReservations = summary.reservationsForDate.filter(
                  (reservation) => String(reservation.salaId) === String(room.id),
                );
                const isOccupied = selectedDate === localDate() && summary.occupiedRoomIds.has(String(room.id));
                return (
                  <article className="rooms-availability-item" key={room.id}>
                    <span className={`rooms-status-dot ${isOccupied ? "rooms-status-dot-busy" : ""}`} aria-hidden="true" />
                    <div>
                      <strong>{room.nazwa}</strong>
                      <span>{room.typSali || "Sala"} · {roomReservations.length} rezerwacji</span>
                    </div>
                    <span className={`rooms-status-label ${isOccupied ? "rooms-status-label-busy" : ""}`}>
                      {isOccupied ? "Zajęta" : roomReservations.length ? "Zaplanowane" : "Dostępna"}
                    </span>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="empty-note">{failedCount ? "Lista sal jest niedostępna bez połączenia z API." : "Brak zarejestrowanych sal."}</p>
          )}
        </section>

        <section className="panel rooms-reservations-panel" aria-labelledby="rooms-reservations-title">
          <div className="panel-heading">
            <div>
              <h2 id="rooms-reservations-title">Rezerwacje dnia</h2>
              <p>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString("pl-PL")}</p>
            </div>
            <Link className="text-link" to="/rezerwacje-sal">Pełny rejestr →</Link>
          </div>
          {loading ? (
            <p className="empty-note" role="status">Pobieranie rezerwacji…</p>
          ) : summary.reservationsForDate.length ? (
            <ul className="compact-list">
              {summary.reservationsForDate.map((reservation) => (
                <li key={reservation.id}>
                  <span className="list-marker" aria-hidden="true">◷</span>
                  <span>
                    <strong>{reservationTime(reservation)} · {summary.roomsById.get(String(reservation.salaId))?.nazwa || "Sala"}</strong>
                    <small>{reservation.cel || "Rezerwacja"}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-note">{failedCount ? "Harmonogram jest niedostępny bez połączenia z API." : "Brak rezerwacji w wybranym dniu."}</p>
          )}
          <Link className="rooms-secondary-link" to="/rezerwacje-pomocy">Rezerwacje pomocy dydaktycznych →</Link>
        </section>
      </div>
    </>
  );
}
