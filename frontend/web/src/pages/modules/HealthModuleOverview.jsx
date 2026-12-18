import { useMemo } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Metric({ label, value, detail, tone }) {
  return (
    <article className={`health-metric health-metric-${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

export function HealthModuleOverview({ recordsByResource, loading, failedCount }) {
  const medicines = recordsByResource.leki || [];
  const incidents = recordsByResource.incydenty || [];
  const contraindications = recordsByResource.przeciwwskazania || [];
  const medicationLog = recordsByResource["rejestr-lekow"] || [];
  const today = localDate();

  const summary = useMemo(() => {
    const activeMedicines = medicines.filter((medicine) =>
      medicine.zgodaRodzica &&
      (!medicine.dataOd || String(medicine.dataOd).slice(0, 10) <= today) &&
      (!medicine.dataDo || String(medicine.dataDo).slice(0, 10) >= today),
    );
    const medicineById = new Map(medicines.map((medicine) => [String(medicine.id), medicine]));
    const logs = medicationLog
      .slice()
      .sort((a, b) => String(b.dataPodania || "").localeCompare(String(a.dataPodania || "")))
      .slice(0, 6)
      .map((entry) => ({ ...entry, medicine: medicineById.get(String(entry.lekId)) }));
    return { activeMedicines, logs };
  }, [medicines, medicationLog, today]);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Zdrowie i bezpieczeństwo</p>
          <h1>Karty medyczne, leki i BHP</h1>
          <p className="page-subtitle">Przegląd zgód, podawania leków i rejestru incydentów.</p>
        </div>
        <Link className="button button-primary" to="/leki-dzieci">Otwórz rejestr leków</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych medycznych nie jest dostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Zestawienie może być niepełne.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie zdrowia i bezpieczeństwa">
        <Metric label="Aktywne zgody na leki" value={loading ? "…" : summary.activeMedicines.length} detail="zgody obejmujące dzisiejszy dzień" tone="orange" />
        <Metric label="Podania zarejestrowane" value={loading ? "…" : medicationLog.length} detail="wpisów w rejestrze podań" tone="green" />
        <Metric label="Incydenty" value={loading ? "…" : incidents.length} detail="zgłoszenia w rejestrze" tone="rose" />
        <Metric label="Przeciwwskazania" value={loading ? "…" : contraindications.length} detail="wpisów wymagających uwzględnienia" tone="amber" />
      </section>

      <div className="health-overview-grid">
        <section className="panel" aria-labelledby="health-log-title">
          <div className="panel-heading">
            <div>
              <h2 id="health-log-title">Ostatnie podania leków</h2>
              <p>Rejestr potwierdzeń personelu.</p>
            </div>
            <Link className="text-link" to="/rejestry-podania-lekow">Pełny rejestr →</Link>
          </div>
          {loading ? (
            <p className="empty-note" role="status">Pobieranie rejestru podań…</p>
          ) : summary.logs.length ? (
            <ul className="compact-list">
              {summary.logs.map((entry, index) => (
                <li key={entry.id ?? `${entry.lekId}-${index}`}>
                  <span className="list-marker" aria-hidden="true">✓</span>
                  <span>
                    <strong>{entry.medicine?.nazwaLeku || "Podanie leku"}</strong>
                    <small>{entry.dataPodania ? new Date(entry.dataPodania).toLocaleString("pl-PL") : "Brak daty"} · {entry.potwierdzeniePodpisu ? "Potwierdzone" : "Oczekuje na potwierdzenie"}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="empty-note">{failedCount ? "Rejestr podań jest niedostępny bez połączenia z API." : "Brak wpisów w rejestrze podań."}</p>}
        </section>

        <aside className="health-shortcuts">
          <section className="panel" aria-labelledby="health-alerts-title">
            <div className="panel-heading">
              <div>
                <h2 id="health-alerts-title">Rejestry wymagające uwagi</h2>
                <p>Dostęp do dokumentacji i zgłoszeń.</p>
              </div>
            </div>
            <div className="quick-links">
              <Link to="/incydenty">Incydenty i księga wypadków <span aria-hidden="true">→</span></Link>
              <Link to="/przeciwwskazania-medyczne">Przeciwwskazania medyczne <span aria-hidden="true">→</span></Link>
              <Link to="/leki-dzieci">Zgody i zlecenia leków <span aria-hidden="true">→</span></Link>
            </div>
          </section>
          <section className="panel health-safety-note" aria-labelledby="health-note-title">
            <span className="list-marker list-marker-alert" aria-hidden="true">!</span>
            <div>
              <h2 id="health-note-title">Informacje wrażliwe</h2>
              <p>Dane medyczne są dostępne zgodnie z uprawnieniami nadanymi przez API.</p>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
