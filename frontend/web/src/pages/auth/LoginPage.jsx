import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function loginMessage(error) {
  if (!error.response) return "Nie można połączyć się z API. Sprawdź, czy backend działa i czy VITE_API_URL jest poprawny.";
  if (error.response.status === 401) return "Nieprawidłowy adres e-mail lub hasło.";
  if (error.response.status === 403) return "To konto nie ma dostępu do panelu.";
  return "Logowanie nie powiodło się. Spróbuj ponownie.";
}

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, enterPreview } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    if (import.meta.env?.DEV && !email.trim() && !password) {
      enterPreview();
      navigate("/", { replace: true });
      return;
    }

    setErrorMessage("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (error) {
      setErrorMessage(loginMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">☀</span>
          <div>
            <p className="brand-name">Słoneczna Kraina</p>
            <p className="brand-caption">System zarządzania placówką</p>
          </div>
        </div>
        <div className="auth-heading">
          <p className="eyebrow">Witamy ponownie</p>
          <h1 id="login-title">Zaloguj się do panelu</h1>
          <p>Użyj konta placówki, aby przejść do systemu.</p>
        </div>
        {errorMessage && <div className="alert alert-error" role="alert">{errorMessage}</div>}
        <form className="form-stack" onSubmit={submit}>
          <div className="form-field">
            <label htmlFor="email">Adres e-mail</label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="username"
              required={!import.meta.env?.DEV}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="password">Hasło</label>
            <input
              id="password"
              type="password"
              name="password"
              autoComplete="current-password"
              required={!import.meta.env?.DEV}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <button className="button button-primary button-wide" type="submit" disabled={submitting}>
            {submitting ? "Logowanie…" : "Zaloguj się"}
          </button>
        </form>
        <p className="auth-footnote">Połączenie chronione autoryzacją JWT.</p>
      </section>
    </main>
  );
}
