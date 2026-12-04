import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function publicationTime(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function AnnouncementsModuleOverview({ recordsByResource, loading, failedCount }) {
  const [search, setSearch] = useState("");
  const [audience, setAudience] = useState("all");
  const announcements = recordsByResource.ogloszenia || [];
  const staff = recordsByResource.pracownicy || [];
  const groups = recordsByResource.grupy || [];

  const sortedAnnouncements = useMemo(() => announcements
    .slice()
    .sort((a, b) => String(b.dataPublikacji || "").localeCompare(String(a.dataPublikacji || "")))
    .map((announcement) => ({
      ...announcement,
      author: staff.find((person) => String(person.id) === String(announcement.autorId)),
      group: groups.find((group) => String(group.id) === String(announcement.grupaId)),
    })), [announcements, staff, groups]);

  const visibleAnnouncements = sortedAnnouncements.filter((announcement) => {
    if (audience === "whole" && announcement.grupaId) return false;
    if (audience === "group" && !announcement.grupaId) return false;
    const term = search.trim().toLocaleLowerCase("pl");
    return !term || `${announcement.tytul || ""} ${announcement.tresc || ""} ${announcement.group?.nazwa || ""}`
      .toLocaleLowerCase("pl")
      .includes(term);
  });
  const publishedCount = announcements.filter((announcement) => {
    const date = publicationTime(announcement.dataPublikacji);
    return date && date <= new Date();
  }).length;
  const scheduledCount = announcements.length - publishedCount;
  const groupTargetedCount = announcements.filter((announcement) => announcement.grupaId).length;

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Ogłoszenia i relacje</p>
          <h1>Tablica ogłoszeń</h1>
          <p className="page-subtitle">Komunikaty dla całej placówki i wybranych grup.</p>
        </div>
        <Link className="button button-primary" to="/ogloszenia">Utwórz ogłoszenie</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych nie jest dostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Powiązania autorów lub grup mogą być niepełne.
        </div>
      )}

      <section className="attendance-metrics" aria-label="Podsumowanie ogłoszeń">
        <article className="stat-card">
          <p className="stat-label">Wszystkie ogłoszenia</p>
          <p className="stat-value">{loading ? "…" : announcements.length}</p>
          <p className="stat-detail">zapisanych w systemie</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Opublikowane</p>
          <p className="stat-value">{loading ? "…" : publishedCount}</p>
          <p className="stat-detail">z datą publikacji w przeszłości</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Zaplanowane</p>
          <p className="stat-value">{loading ? "…" : scheduledCount}</p>
          <p className="stat-detail">z datą publikacji w przyszłości</p>
        </article>
        <article className="stat-card">
          <p className="stat-label">Dla wybranych grup</p>
          <p className="stat-value">{loading ? "…" : groupTargetedCount}</p>
          <p className="stat-detail">pozostałe dotyczą całej placówki</p>
        </article>
      </section>

      <section className="panel announcements-filter-panel" aria-label="Filtrowanie ogłoszeń">
        <label>
          <span>Zakres odbiorców</span>
          <select value={audience} onChange={(event) => setAudience(event.target.value)}>
            <option value="all">Wszystkie ogłoszenia</option>
            <option value="whole">Cała placówka</option>
            <option value="group">Wybrane grupy</option>
          </select>
        </label>
        <label>
          <span>Szukaj ogłoszenia</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tytuł, treść lub grupa" />
        </label>
        <span className="soft-badge">{formatPolishCount(visibleAnnouncements.length, "wynik", "wyniki", "wyników")}</span>
      </section>

      <section className="announcements-list" aria-label="Lista ogłoszeń">
        {loading ? (
          <p className="empty-note" role="status">Pobieranie ogłoszeń…</p>
        ) : visibleAnnouncements.length ? (
          visibleAnnouncements.map((announcement) => {
            const date = publicationTime(announcement.dataPublikacji);
            return (
              <article className="panel announcement-card" key={announcement.id}>
                <div className="announcement-card-top">
                  <span className="announcement-marker" aria-hidden="true">▣</span>
                  <span className="soft-badge">{announcement.group?.nazwa || "Cała placówka"}</span>
                  <time dateTime={announcement.dataPublikacji || undefined}>
                    {date ? date.toLocaleString("pl-PL") : "Brak daty publikacji"}
                  </time>
                </div>
                <h2>{announcement.tytul}</h2>
                <p>{announcement.tresc}</p>
                <div className="announcement-card-footer">
                  <span>Autor: {[announcement.author?.imie, announcement.author?.nazwisko].filter(Boolean).join(" ") || "Nieprzypisany"}</span>
                  <Link to="/ogloszenia">Zarządzaj ogłoszeniem →</Link>
                </div>
              </article>
            );
          })
        ) : (
          <p className="empty-note">{failedCount ? "Ogłoszenia są niedostępne bez połączenia z API." : "Brak ogłoszeń spełniających wybrane kryteria."}</p>
        )}
      </section>
    </>
  );
}
