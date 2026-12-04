import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../../services/apiClient";
import { resourceGroups } from "../../models/resources";

const dashboardEndpoints = {
  attendance: "/api/obecnosci",
  staff: "/api/pracownicy",
  meals: "/api/posilki",
  children: "/api/dzieci",
  groups: "/api/grupy",
  absence: "/api/nieobecnosci-pracownikow",
  medicine: "/api/leki-dzieci",
  incidents: "/api/incydenty",
};

const toArray = (value) => (Array.isArray(value) ? value : []);
const localDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function DashboardPage() {
  const [data, setData] = useState({});
  const [failedCount, setFailedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled(
      Object.entries(dashboardEndpoints).map(async ([key, endpoint]) => {
        const response = await apiClient.get(endpoint, { signal: controller.signal });
        return [key, toArray(response.data)];
      }),
    ).then((results) => {
      if (controller.signal.aborted) return;
      const next = {};
      let failures = 0;
      results.forEach((result) => {
        if (result.status === "fulfilled") {
          const [key, value] = result.value;
          next[key] = value;
        } else if (result.reason?.code !== "ERR_CANCELED") {
          failures += 1;
        }
      });
      setData(next);
      setFailedCount(failures);
      setLoading(false);
    });
    return () => controller.abort();
  }, []);

  const todayCount = useMemo(() => {
    const today = localDate(new Date());
    return (data.attendance || []).filter((item) =>
      String(item.data || "").slice(0, 10) === today &&
      String(item.status || "").toLocaleLowerCase("pl") !== "nieobecny",
    ).length;
  }, [data.attendance]);

  const cards = [
    { title: "Obecność dzisiaj", value: data.attendance ? todayCount : "—", detail: `${data.children?.length ?? "—"} dzieci w rejestrze`, icon: "♧", tone: "orange", href: "/obecnosci" },
    { title: "Personel placówki", value: data.staff?.length ?? "—", detail: `${data.absence?.length ?? "—"} zarejestrowanych nieobecności`, icon: "♙", tone: "amber", href: "/pracownicy" },
    { title: "Grupy i sale", value: data.groups?.length ?? "—", detail: "Zarządzaj grupami i przestrzenią", icon: "⌂", tone: "green", href: "/grupy" },
    { title: "Zdrowie i bezpieczeństwo", value: data.medicine?.length ?? "—", detail: `${data.incidents?.length ?? "—"} wpisów w rejestrze incydentów`, icon: "✚", tone: "rose", href: "/leki-dzieci" },
  ];

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Centrum zarządzania</p>
          <h1>Pulpit główny</h1>
          <p className="page-subtitle">Przegląd najważniejszych danych placówki w jednym miejscu.</p>
        </div>
        <Link className="button button-primary" to="/ogloszenia">＋ Nowe ogłoszenie</Link>
      </div>
      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Nie udało się pobrać danych z {failedCount} {failedCount === 1 ? "modułu" : "modułów"}. Sprawdź dostęp API lub odśwież stronę.
        </div>
      )}
      <section className="stats-grid" aria-label="Podsumowanie placówki">
        {cards.map((card) => (
          <Link className="stat-card" to={card.href} key={card.title}>
            <div className="stat-card-top">
              <span className="stat-label">{card.title}</span>
              <span className={`stat-icon stat-icon-${card.tone}`} aria-hidden="true">{card.icon}</span>
            </div>
            <p className="stat-value">{loading ? <span className="skeleton skeleton-number" /> : card.value}</p>
            <p className="stat-detail">{card.detail}</p>
          </Link>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="panel dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Obszary systemu</h2>
              <p>Przejdź do modułu, którego potrzebujesz.</p>
            </div>
            <span className="soft-badge">10 modułów funkcjonalnych</span>
          </div>
          <div className="module-grid">
            {resourceGroups.map((group) => (
              <div className="module-card" key={group.title}>
                <h3>{group.title}</h3>
                <p>{group.items.length} {group.items.length === 1 ? "obszar" : "obszary"} zarządzania</p>
                <Link to={`/${group.items[0].path}`} aria-label={`Otwórz moduł ${group.title}`}>
                  Otwórz moduł <span aria-hidden="true">→</span>
                </Link>
              </div>
            ))}
          </div>
        </article>
        <aside className="dashboard-side">
          <article className="panel side-panel">
            <div className="panel-heading">
              <div>
                <h2>Jadłospis</h2>
                <p>Najnowsze wpisy w menu.</p>
              </div>
              <Link className="text-link" to="/posilki">Zobacz menu</Link>
            </div>
            {data.meals?.length ? (
              <ul className="compact-list">
                {data.meals.slice(0, 4).map((meal) => (
                  <li key={meal.id}>
                    <span className="list-marker" aria-hidden="true">♨</span>
                    <span><strong>{meal.nazwa}</strong><small>{meal.data ? new Date(`${meal.data}T00:00:00`).toLocaleDateString("pl-PL") : "Termin nieokreślony"}</small></span>
                  </li>
                ))}
              </ul>
            ) : <p className="empty-note">{loading ? "Pobieranie jadłospisu…" : "Brak wpisów w jadłospisie."}</p>}
          </article>
          <article className="panel side-panel">
            <div className="panel-heading">
              <div>
                <h2>Ważne skróty</h2>
                <p>Najczęściej używane widoki.</p>
              </div>
            </div>
            <div className="quick-links">
              <Link to="/grafik-pracy">Grafik pracy <span aria-hidden="true">→</span></Link>
              <Link to="/obecnosci">Rejestr obecności <span aria-hidden="true">→</span></Link>
              <Link to="/rezerwacje-sal">Rezerwacje sal <span aria-hidden="true">→</span></Link>
              <Link to="/incydenty">Incydenty i BHP <span aria-hidden="true">→</span></Link>
            </div>
          </article>
        </aside>
      </section>
    </>
  );
}
