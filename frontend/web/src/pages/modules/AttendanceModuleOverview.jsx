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
  return [person?.imie, person?.nazwisko].filter(Boolean).join(" ") || "Nieznane dziecko";
}

function statusOf(record) {
  if (!record) return "missing";
  const status = String(record.status || "").toLocaleLowerCase("pl");
  if (status.includes("nieobecn") || status.includes("absenc")) return "absent";
  if (record.godzinaOdbioru || status.includes("odebr") || status.includes("wyszed")) {
    return "picked-up";
  }
  return "present";
}

function timeLabel(value) {
  return value ? String(value).slice(0, 5) : "—";
}

function stayLength(record, date) {
  if (!record?.godzinaPrzyjscia) return "—";
  const start = new Date(`${date}T${timeLabel(record.godzinaPrzyjscia)}:00`);
  const end = record.godzinaOdbioru
    ? new Date(`${date}T${timeLabel(record.godzinaOdbioru)}:00`)
    : date === localDate()
      ? new Date()
      : null;
  if (!end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "—";
  const minutes = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 60000));
  return `${Math.floor(minutes / 60)} godz. ${minutes % 60} min`;
}

function MetricCard({ label, value, detail, tone }) {
  return (
    <article className={`attendance-metric attendance-metric-${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

export function AttendanceModuleOverview({ recordsByResource, loading, failedCount }) {
  const [selectedDate, setSelectedDate] = useState(localDate);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [search, setSearch] = useState("");

  const children = recordsByResource.dzieci || [];
  const groups = recordsByResource.grupy || [];
  const attendance = recordsByResource.obecnosci || [];

  const summary = useMemo(() => {
    const groupsById = new Map(groups.map((group) => [String(group.id), group]));
    const recordsByChild = new Map();
    attendance
      .filter((record) => String(record.data || "").slice(0, 10) === selectedDate)
      .slice()
      .sort((a, b) => timeLabel(a.godzinaPrzyjscia).localeCompare(timeLabel(b.godzinaPrzyjscia)))
      .forEach((record) => recordsByChild.set(String(record.dzieckoId), record));

    const rows = children.map((child) => {
      const record = recordsByChild.get(String(child.id));
      const group = groupsById.get(String(child.grupaId));
      return {
        child,
        record,
        group,
        status: statusOf(record),
      };
    });
    const presentCount = rows.filter((row) => row.status === "present").length;
    const pickedUpCount = rows.filter((row) => row.status === "picked-up").length;
    const missingCount = rows.length - presentCount - pickedUpCount;
    return { rows, presentCount, pickedUpCount, missingCount };
  }, [children, groups, attendance, selectedDate]);

  const visibleRows = summary.rows.filter(({ child, group, status }) => {
    if (selectedGroup && String(group?.id) !== selectedGroup) return false;
    if (selectedStatus !== "all" && status !== selectedStatus) return false;
    const term = search.trim().toLocaleLowerCase("pl");
    return !term || `${fullName(child)} ${group?.nazwa || ""}`.toLocaleLowerCase("pl").includes(term);
  });
  const attendanceRate = children.length
    ? Math.round((summary.presentCount / children.length) * 100)
    : 0;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Dzieci i obecności</p>
          <h1>Ewidencja obecności i odbiorów</h1>
          <p className="page-subtitle">Frekwencja dzieci i dzisiejsze wpisy wejść oraz odbiorów.</p>
        </div>
        <Link className="button button-primary" to="/obecnosci">Otwórz rejestr obecności</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych nie jest dostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Statystyki mogą być niepełne.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Dzisiejsze podsumowanie obecności">
        <MetricCard
          label="Dzieci obecne"
          value={loading ? "…" : `${summary.presentCount} / ${children.length}`}
          detail={`${attendanceRate}% zapisanych dzieci`}
          tone="orange"
        />
        <MetricCard
          label="Odebrane"
          value={loading ? "…" : summary.pickedUpCount}
          detail="zakończony pobyt w wybranym dniu"
          tone="indigo"
        />
        <MetricCard
          label="Brak wpisu lub nieobecność"
          value={loading ? "…" : summary.missingCount}
          detail="dzieci bez aktywnego wpisu obecności"
          tone="amber"
        />
        <MetricCard
          label="Zarejestrowane wejścia"
          value={loading ? "…" : attendance.filter((record) => String(record.data || "").slice(0, 10) === selectedDate).length}
          detail={`w dniu ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString("pl-PL")}`}
          tone="green"
        />
      </section>

      <section className="panel attendance-filter-panel" aria-label="Filtrowanie ewidencji obecności">
        <div className="attendance-filters">
          <label>
            <span>Grupa</span>
            <select value={selectedGroup} onChange={(event) => setSelectedGroup(event.target.value)}>
              <option value="">Wszystkie grupy</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>{group.nazwa}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Status</span>
            <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
              <option value="all">Wszystkie dzieci</option>
              <option value="present">Obecne</option>
              <option value="picked-up">Odebrane</option>
              <option value="absent">Nieobecne</option>
              <option value="missing">Brak wpisu</option>
            </select>
          </label>
          <label>
            <span>Dzień ewidencji</span>
            <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
          </label>
          <label className="attendance-search">
            <span>Wyszukaj dziecko lub grupę</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Imię, nazwisko lub grupa"
            />
          </label>
        </div>
      </section>

      <section className="panel attendance-table-panel" aria-labelledby="attendance-table-title">
        <div className="panel-heading">
          <div>
            <h2 id="attendance-table-title">Lista obecności podopiecznych</h2>
            <p>{loading ? "Pobieranie danych…" : `${visibleRows.length} dzieci · ${summary.presentCount} obecnych`}</p>
          </div>
          <Link className="text-link" to="/osoby-upowaznione-odbior">Osoby upoważnione do odbioru →</Link>
        </div>

        {loading ? (
          <p className="empty-note" role="status">Pobieranie ewidencji obecności…</p>
        ) : visibleRows.length ? (
          <div className="table-scroll">
            <table className="data-table attendance-table">
              <thead>
                <tr>
                  <th scope="col">Dziecko</th>
                  <th scope="col">Grupa</th>
                  <th scope="col">Wejście</th>
                  <th scope="col">Czas pobytu</th>
                  <th scope="col">Status</th>
                  <th scope="col">Rejestr</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map(({ child, record, group, status }) => (
                  <tr key={child.id}>
                    <td><strong>{fullName(child)}</strong></td>
                    <td>{group?.nazwa || "Nieprzypisana"}</td>
                    <td>{timeLabel(record?.godzinaPrzyjscia)}</td>
                    <td>{stayLength(record, selectedDate)}</td>
                    <td>
                      <span className={`attendance-status attendance-status-${status}`}>
                        {status === "present" ? "W sali" : status === "picked-up" ? "Odebrane" : status === "absent" ? "Nieobecność" : "Brak wpisu"}
                      </span>
                    </td>
                    <td><Link to="/obecnosci">Otwórz →</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-note">{failedCount ? "Lista jest niedostępna bez połączenia z API." : "Brak dzieci spełniających wybrane kryteria."}</p>
        )}
      </section>

      <div className="attendance-shortcuts" aria-label="Szybkie przejścia">
        <Link className="panel attendance-shortcut" to="/odwolania-posilkow">
          <span aria-hidden="true">×</span>
          <strong>Odwołania posiłków</strong>
          <small>Sprawdź zgłoszenia przypisane do dzieci.</small>
          <span className="text-link">Otwórz rejestr →</span>
        </Link>
        <Link className="panel attendance-shortcut" to="/rodzic-dziecko">
          <span aria-hidden="true">↔</span>
          <strong>Powiązania rodzinne</strong>
          <small>Zweryfikuj relacje rodziców i dzieci.</small>
          <span className="text-link">Otwórz rejestr →</span>
        </Link>
      </div>
    </>
  );
}
