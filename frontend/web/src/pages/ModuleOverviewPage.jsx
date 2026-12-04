import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { getResource, resourceGroups } from "../models/resources";
import { formatPolishCount } from "../utils/polishCount";
import { AnnouncementsModuleOverview } from "./modules/AnnouncementsModuleOverview";
import { AttendanceModuleOverview } from "./modules/AttendanceModuleOverview";
import { CalendarModuleOverview } from "./modules/CalendarModuleOverview";
import { CafeteriaModuleOverview } from "./modules/CafeteriaModuleOverview";
import { FacilityModuleOverview } from "./modules/FacilityModuleOverview";
import { HealthModuleOverview } from "./modules/HealthModuleOverview";
import { RoomsModuleOverview } from "./modules/RoomsModuleOverview";
import { StaffModuleOverview } from "./modules/StaffModuleOverview";
import { SuppliesModuleOverview } from "./modules/SuppliesModuleOverview";
import { TeachingModuleOverview } from "./modules/TeachingModuleOverview";

const relatedResourceKeys = {
  placowka: ["pracownicy", "sale", "dzieci"],
  dydaktyka: ["grupy", "sale", "pracownicy"],
  ogloszenia: ["pracownicy", "grupy"],
};

const groupDescriptions = {
  kadry: "Grafiki pracy, nieobecności, zastępstwa i dokumentacja kadrowa.",
  dzieci: "Dane dzieci, ewidencja obecności oraz informacje o odbiorach.",
  stolowka: "Jadłospisy, diety, alergeny i zgłoszenia dotyczące posiłków.",
  kalendarz: "Wydarzenia placówki i planowanie terminów.",
  pomoce: "Inwentarz, rezerwacje i zgłoszenia usterek pomocy dydaktycznych.",
  dydaktyka: "Plany zajęć, dzienniki i obserwacje pedagogiczne.",
  ogloszenia: "Komunikaty dla rodziców i powiązania rodzinne.",
  zdrowie: "Leki, przeciwwskazania medyczne, incydenty i bezpieczeństwo.",
  sale: "Sale, rezerwacje i harmonogram wykorzystania przestrzeni.",
  placowka: "Grupy przedszkolne i podstawowa struktura placówki.",
};

function recordLabel(record) {
  const person = [record.imie, record.nazwisko].filter(Boolean).join(" ");
  return person || record.nazwa || record.tytul || record.temat || record.cel || "Wpis";
}

function recordDate(resource, record) {
  const dateField = resource.fields.find((field) =>
    ["date", "datetime-local"].includes(field.type) && record[field.key],
  );
  if (!dateField) return "—";
  const value = String(record[dateField.key]);
  const parsed = new Date(dateField.type === "date" ? `${value.slice(0, 10)}T00:00:00` : value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("pl-PL");
}

export function ModuleOverviewPage() {
  const { moduleKey } = useParams();
  const group = resourceGroups.find((item) => item.path === moduleKey);
  const [recordsByResource, setRecordsByResource] = useState({});
  const [loading, setLoading] = useState(true);
  const [failedCount, setFailedCount] = useState(0);

  useEffect(() => {
    if (!group) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setFailedCount(0);

    const relatedResources = (relatedResourceKeys[group.path] || []).map(getResource);
    const resourcesToLoad = [...group.items, ...relatedResources.filter(Boolean)];
    Promise.allSettled(resourcesToLoad.map(async (resource) => {
      const { data } = await resource.service.getAll({ signal: controller.signal });
      if (!Array.isArray(data)) {
        throw new Error(`Nieoczekiwany format odpowiedzi dla ${resource.title}.`);
      }
      return [resource.key, data];
    })).then((results) => {
      if (controller.signal.aborted) return;
      const nextRecords = {};
      let failures = 0;
      results.forEach((result) => {
        if (result.status === "fulfilled") {
          const [key, records] = result.value;
          nextRecords[key] = records;
        } else if (result.reason?.code !== "ERR_CANCELED") {
          failures += 1;
        }
      });
      setRecordsByResource(nextRecords);
      setFailedCount(failures);
      setLoading(false);
    });

    return () => controller.abort();
  }, [group]);

  const summary = useMemo(() => {
    const populatedResources = group?.items.filter((resource) =>
      (recordsByResource[resource.key] || []).length > 0,
    ) || [];
    const totalRecords = group?.items.reduce(
      (total, resource) => total + (recordsByResource[resource.key] || []).length,
      0,
    ) || 0;
    const rows = group?.items.flatMap((resource) =>
      (recordsByResource[resource.key] || []).slice(0, 2).map((record) => ({
        key: `${resource.key}-${resource.keyFields.map((field) => record[field]).join("-")}`,
        resource,
        record,
      })),
    ).slice(0, 8) || [];
    return { populatedResources, totalRecords, rows };
  }, [group, recordsByResource]);

  if (!group) return <Navigate to="/" replace />;
  if (group.path === "dzieci") {
    return (
      <AttendanceModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "stolowka") {
    return (
      <CafeteriaModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "kadry") {
    return (
      <StaffModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "sale") {
    return (
      <RoomsModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "pomoce") {
    return (
      <SuppliesModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "zdrowie") {
    return (
      <HealthModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "placowka") {
    return (
      <FacilityModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "kalendarz") {
    return (
      <CalendarModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "dydaktyka") {
    return (
      <TeachingModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }
  if (group.path === "ogloszenia") {
    return (
      <AnnouncementsModuleOverview
        recordsByResource={recordsByResource}
        loading={loading}
        failedCount={failedCount}
      />
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Przegląd modułu</p>
          <h1>{group.title}</h1>
          <p className="page-subtitle">{groupDescriptions[group.path]}</p>
        </div>
        <Link className="button button-primary" to={`/${group.items[0].path}`}>
          Otwórz rejestr
        </Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Nie udało się pobrać danych z {failedCount} {failedCount === 1 ? "rejestru" : "rejestrów"}. Widoki pozostają dostępne; sprawdź połączenie z API.
        </div>
      )}

      <section className="stats-grid module-overview-stats" aria-label={`Podsumowanie: ${group.title}`}>
        <article className="stat-card">
          <div className="stat-card-top"><span className="stat-label">Rejestry</span><span className="stat-icon stat-icon-orange" aria-hidden="true">▤</span></div>
          <p className="stat-value">{group.items.length}</p>
          <p className="stat-detail">obszarów w tym module</p>
        </article>
        <article className="stat-card">
          <div className="stat-card-top"><span className="stat-label">Rekordy</span><span className="stat-icon stat-icon-amber" aria-hidden="true">◷</span></div>
          <p className="stat-value">{loading ? "…" : summary.totalRecords}</p>
          <p className="stat-detail">łącznie w dostępnych rejestrach</p>
        </article>
        <article className="stat-card">
          <div className="stat-card-top"><span className="stat-label">Uzupełnione rejestry</span><span className="stat-icon stat-icon-green" aria-hidden="true">✓</span></div>
          <p className="stat-value">{loading ? "…" : `${summary.populatedResources.length} / ${group.items.length}`}</p>
          <p className="stat-detail">zawierają zapisane dane</p>
        </article>
        <article className="stat-card">
          <div className="stat-card-top"><span className="stat-label">Połączenie</span><span className="stat-icon stat-icon-rose" aria-hidden="true">●</span></div>
          <p className="stat-value">{loading ? "…" : failedCount ? "API" : "Gotowe"}</p>
          <p className="stat-detail">{loading ? "sprawdzanie rejestrów" : failedCount ? "sprawdź dostęp do serwera" : "dane pobrane z systemu"}</p>
        </article>
      </section>

      <div className="module-overview-layout">
        <section className="panel" aria-labelledby="module-resources-title">
          <div className="panel-heading">
            <div>
              <h2 id="module-resources-title">Widoki i rejestry</h2>
              <p>Wybierz obszar, aby przejść do listy i formularza.</p>
            </div>
            <span className="soft-badge">{group.items.length} widoków</span>
          </div>
          <div className="module-grid">
            {group.items.map((resource) => {
              const count = recordsByResource[resource.key]?.length;
              return (
                <article className="module-card module-resource-card" key={resource.key}>
                  <div className="module-resource-top">
                    <span className="nav-icon" aria-hidden="true">{resource.icon}</span>
                    <span className="soft-badge">{loading ? "…" : `${count || 0} rekordów`}</span>
                  </div>
                  <h3>{resource.title}</h3>
                  <p>{formatPolishCount(resource.fields.length, "pole formularza", "pola formularza", "pól formularza")}</p>
                  <Link to={`/${resource.path}`} aria-label={`Otwórz ${resource.title}`}>
                    Otwórz rejestr <span aria-hidden="true">→</span>
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        <aside className="dashboard-side">
          <section className="panel module-latest-panel" aria-labelledby="module-latest-title">
            <div className="panel-heading">
              <div>
                <h2 id="module-latest-title">Dostępne dane</h2>
                <p>Podgląd rekordów pobranych z API.</p>
              </div>
            </div>
            {loading ? (
              <p className="empty-note">Pobieranie danych…</p>
            ) : summary.rows.length ? (
              <ul className="compact-list">
                {summary.rows.map(({ key, resource, record }) => (
                  <li key={key}>
                    <span className="list-marker" aria-hidden="true">{resource.icon}</span>
                    <span>
                      <strong>{recordLabel(record)}</strong>
                      <small>{resource.title} · {recordDate(resource, record)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-note">{failedCount ? "Rejestry są niedostępne bez połączenia z API." : "Brak zapisanych rekordów w tym module."}</p>
            )}
          </section>
          <section className="panel module-shortcuts" aria-labelledby="module-shortcuts-title">
            <div className="panel-heading">
              <div>
                <h2 id="module-shortcuts-title">Szybkie przejścia</h2>
                <p>Najważniejsze rejestry w module.</p>
              </div>
            </div>
            <div className="quick-links">
              {group.items.slice(0, 4).map((resource) => (
                <Link to={`/${resource.path}`} key={resource.key}>
                  {resource.title}<span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
