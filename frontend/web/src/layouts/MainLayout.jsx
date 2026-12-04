import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { resourceGroups } from "../models/resources";
import { useAuth } from "../context/AuthContext";

export function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logout();
    } catch {
      setLogoutError("Nie udało się unieważnić sesji na serwerze. Token lokalny został usunięty.");
    }
    navigate("/login", { replace: true });
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const term = query.trim().toLocaleLowerCase("pl");
    if (!term) return;
    const resource = resourceGroups
      .flatMap((group) => group.items)
      .find((item) => item.title.toLocaleLowerCase("pl").includes(term));
    if (resource) {
      navigate(`/${resource.path}`);
      setMenuOpen(false);
    }
  };

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Zamknij menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-inner">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">☀</div>
            <div>
              <p className="brand-name">Słoneczna Kraina</p>
              <p className="brand-caption">System zarządzania</p>
            </div>
          </div>
          <nav className="main-nav" aria-label="Nawigacja główna">
            <NavLink
              to="/"
              end
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
            >
              <span className="nav-icon" aria-hidden="true">⌂</span>
              Pulpit główny
            </NavLink>
            <section className="nav-group" aria-labelledby="module-overviews-title">
              <h2 className="nav-group-title" id="module-overviews-title">Pulpity modułów</h2>
              {resourceGroups.map((group) => (
                <NavLink
                  key={group.path}
                  to={`/moduly/${group.path}`}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
                >
                  <span className="nav-icon" aria-hidden="true">{group.items[0]?.icon || "▤"}</span>
                  <span>{group.title}</span>
                </NavLink>
              ))}
            </section>
            <h2 className="nav-group-title nav-resources-title">Rejestry</h2>
            {resourceGroups.map((group) => (
              <section className="nav-group" key={group.title} aria-label={group.title}>
                <h3 className="nav-group-title">{group.title}</h3>
                {group.items.map((item) => (
                  <NavLink
                    key={item.key}
                    to={`/${item.path}`}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
                  >
                    <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                    <span>{item.title}</span>
                  </NavLink>
                ))}
              </section>
            ))}
          </nav>
        </div>
        <div className="sidebar-footer">
          <div className="user-avatar" aria-hidden="true">
            {(user?.userName || user?.email || "U").slice(0, 2).toLocaleUpperCase("pl")}
          </div>
          <div className="user-details">
            <p className="user-name">{user?.userName || user?.email || "Użytkownik"}</p>
            <p className="user-role">{user?.roles?.join(", ") || "Użytkownik placówki"}</p>
          </div>
          <button className="icon-button logout-button" type="button" onClick={handleLogout} aria-label="Wyloguj się" title="Wyloguj się">
            ⇥
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            type="button"
            aria-label={menuOpen ? "Zamknij menu" : "Otwórz menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span aria-hidden="true">☰</span>
          </button>
          <form className="global-search" role="search" onSubmit={handleSearch}>
            <label className="sr-only" htmlFor="global-search">Szukaj modułu</label>
            <span aria-hidden="true">⌕</span>
            <input
              id="global-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Szukaj modułu, np. dzieci, grafik, posiłki…"
            />
          </form>
          <div className="topbar-date">
            <span className="status-dot" aria-hidden="true" />
            <time dateTime={new Date().toISOString()}>
              {new Intl.DateTimeFormat("pl-PL", { dateStyle: "full" }).format(new Date())}
            </time>
          </div>
        </header>
        {logoutError && <p className="alert alert-warning topbar-alert" role="status">{logoutError}</p>}
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
