import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function fullName(person) {
  return [person?.imie, person?.nazwisko].filter(Boolean).join(" ") || "Nieprzypisany";
}

export function FacilityModuleOverview({ recordsByResource, loading, failedCount }) {
  const groups = recordsByResource.grupy || [];
  const staff = recordsByResource.pracownicy || [];
  const rooms = recordsByResource.sale || [];
  const children = recordsByResource.dzieci || [];
  const staffById = new Map(staff.map((person) => [String(person.id), person]));
  const roomsById = new Map(rooms.map((room) => [String(room.id), room]));

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Zarządzanie placówką</p>
          <h1>Struktura grup i przypisania</h1>
          <p className="page-subtitle">Oddziały, wychowawcy, sale i liczba zapisanych dzieci.</p>
        </div>
        <Link className="button button-primary" to="/grupy">Otwórz rejestr grup</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Nie udało się pobrać części danych struktury placówki ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}).
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie struktury placówki">
        <article className="stat-card">
          <p className="stat-label">Grupy przedszkolne</p>
          <p className="stat-value">{loading ? "…" : groups.length}</p>
          <p className="stat-detail">zdefiniowanych oddziałów</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Dzieci</p>
          <p className="stat-value">{loading ? "…" : children.length}</p>
          <p className="stat-detail">zapisanych do placówki</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Pracownicy</p>
          <p className="stat-value">{loading ? "…" : staff.length}</p>
          <p className="stat-detail">w rejestrze personelu</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Sale</p>
          <p className="stat-value">{loading ? "…" : rooms.length}</p>
          <p className="stat-detail">zarejestrowanych przestrzeni</p>
        </article>
      </section>

      <section className="facility-groups-section" aria-labelledby="facility-groups-title">
        <div className="panel-heading facility-groups-heading">
          <div>
            <h2 id="facility-groups-title">Aktywne oddziały przedszkolne</h2>
            <p>Przypisani wychowawcy, sale oraz liczebność grup.</p>
          </div>
          <Link className="text-link" to="/grupy">Zarządzaj grupami →</Link>
        </div>
        {loading ? (
          <p className="empty-note" role="status">Pobieranie struktury placówki…</p>
        ) : groups.length ? (
          <div className="facility-group-grid">
            {groups.map((group) => {
              const childCount = children.filter((child) => String(child.grupaId) === String(group.id)).length;
              const assignedTeachers = Array.isArray(group.pracownikIds) && group.pracownikIds.length
                ? group.pracownikIds
                    .map((id) => staffById.get(String(id)))
                    .filter(Boolean)
                    .map(fullName)
                    .join(", ")
                : fullName(staffById.get(String(group.wychowawcaId)));
              const room = roomsById.get(String(group.salaId));
              return (
                <article className="panel facility-group-card" key={group.id}>
                  <div className="facility-group-card-heading">
                    <span className="facility-group-mark" aria-hidden="true">♧</span>
                    <div>
                      <h3>{group.nazwa}</h3>
                      <p>{group.wiekDzieci || "Wiek nieokreślony"}</p>
                    </div>
                  </div>
                  <dl>
                    <div><dt>Wychowawcy</dt><dd>{assignedTeachers}</dd></div>
                    <div><dt>Sala</dt><dd>{room?.nazwa || "Nieprzypisana"}</dd></div>
                    <div><dt>Dzieci</dt><dd>{group.limitMiejsc ? `${childCount} / ${group.limitMiejsc}` : childCount}</dd></div>
                  </dl>
                  <Link to="/grupy">Edytuj przypisania →</Link>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="empty-note">{failedCount ? "Grupy są niedostępne bez połączenia z API." : "Brak zdefiniowanych grup."}</p>
        )}
      </section>

      <div className="facility-shortcuts">
        <Link className="panel" to="/pracownicy">Rejestr pracowników <span aria-hidden="true">→</span></Link>
        <Link className="panel" to="/sale">Rejestr sal <span aria-hidden="true">→</span></Link>
        <Link className="panel" to="/dzieci">Rejestr dzieci <span aria-hidden="true">→</span></Link>
      </div>
    </>
  );
}
