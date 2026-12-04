import { Link } from "react-router-dom";
import { resourceGroups } from "../../models/resources";
import { formatPolishCount } from "../../utils/polishCount";

const moduleDescriptions = {
  kadry: "Grafiki pracy, nieobecności i sprawy kadrowe.",
  dzieci: "Dzieci, obecności, odbiory i kontakt z rodziną.",
  stolowka: "Jadłospisy, diety, alergeny i posiłki.",
  kalendarz: "Wydarzenia i ważne terminy placówki.",
  pomoce: "Wyposażenie, rezerwacje i zgłoszenia usterek.",
  dydaktyka: "Plany zajęć, dzienniki i obserwacje.",
  ogloszenia: "Komunikaty dla rodziców i grup.",
  zdrowie: "Leki, bezpieczeństwo i zdarzenia zdrowotne.",
  sale: "Dostępność sal oraz harmonogram rezerwacji.",
  placowka: "Grupy, wychowawcy i organizacja przedszkola.",
};

export function DashboardPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Centrum zarządzania</p>
          <h1>Pulpit główny</h1>
          <p className="page-subtitle">Wybierz moduł, aby przejść do jego pulpitu i rejestrów.</p>
        </div>
      </div>

      <section className="panel dashboard-modules dashboard-module-directory" aria-labelledby="module-groups-title">
        <div className="panel-heading">
          <div>
            <h2 id="module-groups-title">Moduły aplikacji</h2>
            <p>Wszystkie obszary systemu dostępne z jednego miejsca.</p>
          </div>
          <span className="soft-badge">{resourceGroups.length} modułów</span>
        </div>
        <nav className="module-grid" aria-label="Moduły aplikacji">
          {resourceGroups.map((group) => (
            <Link
              className="module-card dashboard-module-card"
              key={group.path}
              to={`/moduly/${group.path}`}
              aria-label={`Otwórz moduł ${group.title}`}
            >
              <span className="module-launch-top">
                <span className="module-launch-icon" aria-hidden="true">
                  {group.items[0]?.icon || "▤"}
                </span>
                <span className="soft-badge">
                  {formatPolishCount(group.items.length, "rejestr", "rejestry", "rejestrów")}
                </span>
              </span>
              <h3>{group.title}</h3>
              <p>{moduleDescriptions[group.path]}</p>
              <span className="module-launch-action">Otwórz moduł <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </nav>
      </section>
    </>
  );
}
