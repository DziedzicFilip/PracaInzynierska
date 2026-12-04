import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function Metric({ label, value, detail, tone }) {
  return (
    <article className={`supplies-metric supplies-metric-${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

function isActiveReservation(reservation, now) {
  const startsAt = reservation.dataOd ? new Date(reservation.dataOd) : null;
  const endsAt = reservation.dataDo ? new Date(reservation.dataDo) : null;
  return startsAt && endsAt &&
    !Number.isNaN(startsAt.getTime()) &&
    !Number.isNaN(endsAt.getTime()) &&
    startsAt <= now &&
    endsAt >= now;
}

export function SuppliesModuleOverview({ recordsByResource, loading, failedCount }) {
  const [search, setSearch] = useState("");
  const supplies = recordsByResource.pomoce || [];
  const reservations = recordsByResource["rezerwacje-pomocy"] || [];
  const repairs = recordsByResource["usterki-pomocy"] || [];

  const summary = useMemo(() => {
    const activeReservations = reservations.filter((reservation) =>
      isActiveReservation(reservation, new Date()),
    );
    const openRepairs = repairs.filter((repair) =>
      !["zamknięta", "zamknieta", "rozwiązana", "rozwiazana", "zakończona", "zakonczona"].includes(
        String(repair.status || "").toLocaleLowerCase("pl"),
      ),
    );
    const totalQuantity = supplies.reduce((total, item) => total + (Number(item.stanIlosciowy) || 0), 0);
    const categories = [...new Set(supplies.map((item) => item.typ).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pl"));
    return { activeReservations, openRepairs, totalQuantity, categories };
  }, [supplies, reservations, repairs]);

  const visibleSupplies = supplies.filter((item) =>
    `${item.nazwa || ""} ${item.typ || ""}`.toLocaleLowerCase("pl").includes(search.trim().toLocaleLowerCase("pl")),
  );

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Pomoce dydaktyczne</p>
          <h1>Magazyn sprzętu i pomocy</h1>
          <p className="page-subtitle">Kategorie zasobów, stan ilościowy i rezerwacje wyposażenia.</p>
        </div>
        <Link className="button button-primary" to="/pomoce-dydaktyczne">Otwórz inwentarz</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych magazynowych nie jest dostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Zestawienie może być niepełne.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie magazynu">
        <Metric label="Pozycje inwentarza" value={loading ? "…" : supplies.length} detail="rodzajów wyposażenia" tone="orange" />
        <Metric label="Stan ilościowy" value={loading ? "…" : summary.totalQuantity} detail="sztuk według ewidencji" tone="green" />
        <Metric label="Aktywne rezerwacje" value={loading ? "…" : summary.activeReservations.length} detail="wypożyczenia trwające teraz" tone="amber" />
        <Metric label="Otwarte zgłoszenia" value={loading ? "…" : summary.openRepairs.length} detail="usterki lub braki do sprawdzenia" tone="rose" />
      </section>

      <section className="supplies-categories" aria-label="Kategorie wyposażenia">
        {summary.categories.length ? summary.categories.map((category) => {
          const count = supplies.filter((item) => item.typ === category).length;
          return (
            <article className="panel supplies-category" key={category}>
              <span className="supplies-category-icon" aria-hidden="true">▤</span>
              <strong>{category}</strong>
              <span>{formatPolishCount(count, "pozycja", "pozycje", "pozycji")}</span>
            </article>
          );
        }) : <p className="empty-note">{loading ? "Pobieranie kategorii…" : "Brak zdefiniowanych kategorii."}</p>}
      </section>

      <section className="panel supplies-inventory-panel" aria-labelledby="supplies-inventory-title">
        <div className="panel-heading supplies-inventory-heading">
          <div>
            <h2 id="supplies-inventory-title">Stan magazynowy</h2>
            <p>{loading ? "Pobieranie danych…" : `${visibleSupplies.length} z ${supplies.length} pozycji`}</p>
          </div>
          <label className="supplies-search">
            <span className="sr-only">Szukaj w inwentarzu</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Szukaj wyposażenia…" />
          </label>
        </div>
        {loading ? (
          <p className="empty-note" role="status">Pobieranie inwentarza…</p>
        ) : visibleSupplies.length ? (
          <div className="table-scroll">
            <table className="data-table supplies-table">
              <thead>
                <tr>
                  <th scope="col">Nazwa</th>
                  <th scope="col">Kategoria</th>
                  <th scope="col">Liczba sztuk</th>
                  <th scope="col">Sala przypisana</th>
                  <th scope="col">Akcja</th>
                </tr>
              </thead>
              <tbody>
                {visibleSupplies.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.nazwa}</strong></td>
                    <td>{item.typ || "—"}</td>
                    <td>{Number(item.stanIlosciowy) || 0}</td>
                    <td>{item.salaPrzypisanaId ? "Przypisana" : "Nieprzypisana"}</td>
                    <td><Link to="/pomoce-dydaktyczne">Otwórz →</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="empty-note">{failedCount ? "Inwentarz jest niedostępny bez połączenia z API." : "Brak pozycji spełniających kryteria wyszukiwania."}</p>}
      </section>

      <div className="supplies-footer-links">
        <Link className="text-link" to="/rezerwacje-pomocy">Rezerwacje wyposażenia →</Link>
        <Link className="text-link" to="/usterki-pomocy">Zgłoś usterkę lub brak →</Link>
      </div>
    </>
  );
}
