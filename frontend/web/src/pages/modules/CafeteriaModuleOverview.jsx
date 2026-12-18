import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPolishCount } from "../../utils/polishCount";

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function MetricCard({ label, value, detail, tone }) {
  return (
    <article className={`cafeteria-metric cafeteria-metric-${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

export function CafeteriaModuleOverview({ recordsByResource, loading, failedCount }) {
  const [selectedDate, setSelectedDate] = useState(localDate);
  const meals = recordsByResource.posilki || [];
  const cancellations = recordsByResource["odwolania-posilkow"] || [];
  const diets = recordsByResource.diety || [];
  const allergens = recordsByResource.alergeny || [];
  const childrenDiets = recordsByResource["dziecko-dieta"] || [];
  const childrenAllergens = recordsByResource["dziecko-alergen"] || [];
  const mealsAllergens = recordsByResource["posilek-alergen"] || [];

  const summary = useMemo(() => {
    const dietCounts = new Map();
    childrenDiets.forEach(({ dietaId }) => {
      dietCounts.set(String(dietaId), (dietCounts.get(String(dietaId)) || 0) + 1);
    });
    const allergenCounts = new Map();
    childrenAllergens.forEach(({ alergenId }) => {
      allergenCounts.set(String(alergenId), (allergenCounts.get(String(alergenId)) || 0) + 1);
    });
    const allergenNamesByMeal = new Map();
    const allergenById = new Map(allergens.map((allergen) => [String(allergen.id), allergen.nazwa]));
    mealsAllergens.forEach(({ posilekId, alergenId }) => {
      const name = allergenById.get(String(alergenId));
      if (!name) return;
      const key = String(posilekId);
      allergenNamesByMeal.set(key, [...(allergenNamesByMeal.get(key) || []), name]);
    });
    const mealsToday = meals.filter((meal) => String(meal.data || "").slice(0, 10) === selectedDate);
    const cancellationsToday = cancellations.filter((entry) =>
      String(entry.dataPosilku || "").slice(0, 10) === selectedDate,
    );
    return {
      mealsToday,
      cancellationsToday,
      dietCounts,
      allergenCounts,
      allergenNamesByMeal,
      totalDietAssignments: childrenDiets.length,
      totalAllergyReports: childrenAllergens.length,
    };
  }, [meals, cancellations, allergens, childrenDiets, childrenAllergens, mealsAllergens, selectedDate]);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Stołówka i diety</p>
          <h1>Zapotrzebowanie żywieniowe</h1>
          <p className="page-subtitle">Menu dnia, odwołania posiłków oraz zestawienie diet i alergenów.</p>
        </div>
        <Link className="button button-primary" to="/posilki">Otwórz jadłospis</Link>
      </div>

      {failedCount > 0 && (
        <div className="alert alert-warning" role="status">
          Część danych nie jest dostępna ({formatPolishCount(failedCount, "rejestr", "rejestry", "rejestrów")}). Zestawienie może być niepełne.
        </div>
      )}

      <section className="cafeteria-date-panel panel" aria-label="Wybór dnia jadłospisu">
        <div>
          <h2>Raport dla kuchni</h2>
          <p>Wybierz dzień, aby sprawdzić menu i odwołania posiłków.</p>
        </div>
        <label>
          <span>Dzień</span>
          <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
        </label>
      </section>

      <section className="cafeteria-metrics" aria-label="Dzienne zapotrzebowanie">
        <MetricCard
          label="Pozycje jadłospisu"
          value={loading ? "…" : summary.mealsToday.length}
          detail="zaplanowanych posiłków"
          tone="orange"
        />
        <MetricCard
          label="Odwołania posiłków"
          value={loading ? "…" : summary.cancellationsToday.length}
          detail="zgłoszenia na wybrany dzień"
          tone="green"
        />
        <MetricCard
          label="Przypisania diet"
          value={loading ? "…" : summary.totalDietAssignments}
          detail={`${diets.length} rodzajów diet w rejestrze`}
          tone="amber"
        />
        <MetricCard
          label="Zgłoszone alergie"
          value={loading ? "…" : summary.totalAllergyReports}
          detail={`${allergens.length} alergenów w rejestrze`}
          tone="rose"
        />
      </section>

      <section className="panel cafeteria-menu-panel" aria-labelledby="cafeteria-menu-title">
        <div className="panel-heading">
          <div>
            <h2 id="cafeteria-menu-title">Jadłospis na {new Date(`${selectedDate}T00:00:00`).toLocaleDateString("pl-PL")}</h2>
            <p>Pozycje zapisane w systemie dla wybranego dnia.</p>
          </div>
          <Link className="text-link" to="/odwolania-posilkow">Lista odwołań →</Link>
        </div>
        {loading ? (
          <p className="empty-note" role="status">Pobieranie jadłospisu…</p>
        ) : summary.mealsToday.length ? (
          <div className="cafeteria-menu-list">
            {summary.mealsToday.map((meal) => {
              const mealAllergens = summary.allergenNamesByMeal.get(String(meal.id)) || [];
              return (
                <article className="cafeteria-menu-item" key={meal.id}>
                  <span className="cafeteria-menu-icon" aria-hidden="true">♨</span>
                  <div>
                    <h3>{meal.nazwa}</h3>
                    <p>{meal.opis || "Brak dodatkowego opisu."}</p>
                    {mealAllergens.length > 0 && (
                      <span className="cafeteria-allergen-note">
                        Alergeny: {mealAllergens.join(", ")}
                      </span>
                    )}
                  </div>
                  <Link to="/posilki" aria-label={`Zarządzaj posiłkiem ${meal.nazwa}`}>Szczegóły →</Link>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="empty-note">{failedCount ? "Jadłospis jest niedostępny bez połączenia z API." : "Brak pozycji jadłospisu na wybrany dzień."}</p>
        )}
      </section>

      <section className="panel cafeteria-special-panel" aria-labelledby="cafeteria-special-title">
        <div className="panel-heading">
          <div>
            <h2 id="cafeteria-special-title">Diety i alergeny wymagające uwagi</h2>
            <p>Zestawienie przypisań bez ujawniania danych identyfikujących dzieci.</p>
          </div>
        </div>
        <div className="cafeteria-special-grid">
          <div>
            <h3>Diety specjalne</h3>
            {diets.length ? (
              <ul className="cafeteria-count-list">
                {diets.map((diet) => (
                  <li key={diet.id}>
                    <span>{diet.nazwa}</span>
                    <strong>{summary.dietCounts.get(String(diet.id)) || 0}</strong>
                  </li>
                ))}
              </ul>
            ) : <p className="empty-note">{loading ? "Pobieranie diet…" : "Brak zarejestrowanych diet."}</p>}
            <Link className="text-link" to="/dziecko-dieta">Zarządzaj przypisaniami diet →</Link>
          </div>
          <div>
            <h3>Alergeny</h3>
            {allergens.length ? (
              <ul className="cafeteria-count-list">
                {allergens.map((allergen) => (
                  <li key={allergen.id}>
                    <span>{allergen.nazwa}</span>
                    <strong>{summary.allergenCounts.get(String(allergen.id)) || 0}</strong>
                  </li>
                ))}
              </ul>
            ) : <p className="empty-note">{loading ? "Pobieranie alergenów…" : "Brak zarejestrowanych alergenów."}</p>}
            <Link className="text-link" to="/dziecko-alergen">Zarządzaj alergiami →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
