import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import apiClient from "../services/apiClient";

function apiErrorMessage(error) {
  const status = error.response?.status;
  if (!error.response) return "Brak połączenia z API. Sprawdź backend i konfigurację VITE_API_URL.";
  if (status === 400) {
    const errors = error.response.data?.errors;
    if (errors && typeof errors === "object") {
      const messages = Object.values(errors).flat().filter(Boolean);
      if (messages.length) return messages.join(" ");
    }
    return error.response.data?.detail || error.response.data?.message || "Serwer odrzucił nieprawidłowe dane.";
  }
  if (status === 401) return "Sesja wygasła. Zaloguj się ponownie.";
  if (status === 403) return "Nie masz uprawnień do wykonania tej operacji.";
  if (status === 404) return "Nie znaleziono wskazanego rekordu.";
  if (status === 409) return error.response.data?.detail || "Dane kolidują z istniejącym rekordem.";
  if (status >= 500) return "Wystąpił błąd serwera. Spróbuj ponownie później.";
  return "Operacja nie powiodła się.";
}

function displayName(record) {
  if (!record) return "";
  const name = [record.imie, record.nazwisko].filter(Boolean).join(" ");
  return name || record.nazwa || record.tytul || record.cel || record.temat || record.czynnosc || record.opis || "";
}

function emptyForm(fields) {
  return Object.fromEntries(
    fields.map((item) => [
      item.key,
      item.type === "checkbox" ? false : item.type === "multiselect" ? [] : "",
    ]),
  );
}

function formatValue(value, field, optionsForField = []) {
  if (value === null || value === undefined || value === "") return "—";
  if (field.type === "checkbox") return value ? "Tak" : "Nie";
  if (field.type === "multiselect") {
    const list = Array.isArray(value) ? value : [];
    if (!list.length) return "—";
    return list
      .map((entryId) => {
        const found = optionsForField.find((opt) => String(opt.id) === String(entryId));
        return found ? displayName(found) || `#${entryId}` : `#${entryId}`;
      })
      .join(", ");
  }
  if (field.type === "select") {
    if (Array.isArray(field.options)) {
      const match = field.options.find((opt) => String(opt.value) === String(value));
      if (match) return match.label;
    } else if (optionsForField.length) {
      const match = optionsForField.find((opt) => String(opt.id) === String(value));
      if (match) return displayName(match) || String(value);
    }
  }
  if (field.type === "date") {
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("pl-PL");
  }
  if (field.type === "datetime-local") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("pl-PL");
  }
  return String(value);
}

function FormField({ field, value, onChange, options, optionError, idPrefix }) {
  const id = `${idPrefix}-${field.key}`;
  if (field.type === "checkbox") {
    return (
      <div className="form-field form-field-checkbox">
        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(field.key, event.target.checked)} />
        <label htmlFor={id}>{field.label}</label>
      </div>
    );
  }

  if (field.type === "multiselect") {
    const selected = Array.isArray(value) ? value.map(String) : [];
    const toggleItem = (optionId) => {
      const key = String(optionId);
      const next = selected.includes(key)
        ? selected.filter((item) => item !== key)
        : [...selected, key];
      onChange(field.key, next);
    };
    return (
      <div className="form-field">
        <label>{field.label}</label>
        <div className="multiselect-box" role="group" aria-label={field.label}>
          {options.length ? (
            options.map((option) => (
              <label key={option.id} className="multiselect-option">
                <input
                  type="checkbox"
                  checked={selected.includes(String(option.id))}
                  onChange={() => toggleItem(option.id)}
                />
                <span>{displayName(option) || `Rekord ${option.id}`}</span>
              </label>
            ))
          ) : (
            <span className="field-note">{optionError || "Brak dostępnych opcji."}</span>
          )}
        </div>
      </div>
    );
  }

  const staticOptions = Array.isArray(field.options) ? field.options : null;

  return (
    <div className="form-field">
      <label htmlFor={id}>{field.label}{field.required && <span aria-hidden="true"> *</span>}</label>
      {field.type === "textarea" ? (
        <textarea id={id} name={field.key} required={field.required} readOnly={field.readOnly} value={value ?? ""} onChange={(event) => onChange(field.key, event.target.value)} rows="3" />
      ) : field.type === "select" ? (
        <>
          <select
            id={id}
            name={field.key}
            required={field.required}
            value={value ?? ""}
            onChange={(event) => onChange(field.key, event.target.value)}
            aria-describedby={optionError ? `${id}-error` : undefined}
          >
            <option value="">{field.nullable ? "— Nie przypisano —" : "Wybierz…"}</option>
            {staticOptions
              ? staticOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))
              : options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {displayName(option) || `Rekord ${option.id}`}
                  </option>
                ))}
          </select>
          {optionError && <span id={`${id}-error`} className="field-note field-note-error">{optionError}</span>}
        </>
      ) : (
        <input
          id={id}
          name={field.key}
          type={field.type}
          required={field.required}
          readOnly={field.readOnly}
          min={field.min}
          max={field.max}
          step={field.step}
          value={value ?? ""}
          onChange={(event) => onChange(field.key, event.target.value)}
        />
      )}
    </div>
  );
}

export function CrudPage({ resource }) {
  const { user } = useAuth();
  const canManage = (user?.roles || []).some((role) =>
    ["Administrator", "SuperAdministrator", "Dyrektor"].includes(role),
  );
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({});
  const [optionErrors, setOptionErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const activeFields = !editing && resource.createFields ? resource.createFields : resource.fields;
  const [form, setForm] = useState(() => emptyForm(resource.createFields || resource.fields));
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    setEditing(null);
    setForm(emptyForm(resource.createFields || resource.fields));
    setErrorMessage("");
    setNotice("");
  }, [resource]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    resource.service.getAll({ signal: controller.signal })
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch((error) => {
        if (error.code !== "ERR_CANCELED") setErrorMessage(apiErrorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [resource]);

  useEffect(() => {
    const allFields = [...resource.fields, ...(resource.createFields || [])];
    const selects = allFields.filter((item) => item.endpoint && ["select", "multiselect"].includes(item.type));
    if (!selects.length) return undefined;
    const controller = new AbortController();
    Promise.all(selects.map(async (item) => {
      try {
        const response = await apiClient.get(item.endpoint, { signal: controller.signal });
        return [item.key, Array.isArray(response.data) ? response.data : null];
      } catch (error) {
        return [item.key, error.code === "ERR_CANCELED" ? null : error];
      }
    })).then((results) => {
      if (controller.signal.aborted) return;
      const loaded = {};
      const failures = {};
      results.forEach(([key, result]) => {
        if (Array.isArray(result)) loaded[key] = result;
        else if (result) failures[key] = apiErrorMessage(result);
      });
      setOptions((previous) => ({ ...previous, ...loaded }));
      setOptionErrors((previous) => ({ ...previous, ...failures }));
    });
    return () => controller.abort();
  }, [resource]);

  const visibleItems = useMemo(() => {
    const term = filter.trim().toLocaleLowerCase("pl");
    if (!term) return items;
    return items.filter((item) => resource.fields.some((itemField) =>
      formatValue(item[itemField.key], itemField, options[itemField.key]).toLocaleLowerCase("pl").includes(term),
    ));
  }, [items, filter, resource, options]);

  const columns = resource.fields.slice(0, 5);
  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm(resource.createFields || resource.fields));
  };

  const startEdit = (item) => {
    setEditing(item);
    setForm(Object.fromEntries(resource.fields.map((itemField) => {
      let value = item[itemField.key];
      if (itemField.type === "multiselect") return [itemField.key, Array.isArray(value) ? value.map(String) : []];
      if (itemField.type === "datetime-local" && value) value = String(value).slice(0, 16);
      if (itemField.type === "date" && value) value = String(value).slice(0, 10);
      if (itemField.type === "time" && value) value = String(value).slice(0, 5);
      return [itemField.key, value ?? ""];
    })));
    setErrorMessage("");
    setNotice("");
  };

  const handleChange = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");
    const payload = {};
    for (const itemField of activeFields) {
      let value = form[itemField.key];
      if (itemField.type === "multiselect") {
        value = Array.isArray(value) ? value.map(Number).filter((num) => !Number.isNaN(num)) : [];
      } else if (value === "" && itemField.nullable) {
        value = null;
      } else if (value === "" && itemField.type === "number") {
        value = null;
      } else if (itemField.type === "number" && value !== "" && value !== null) {
        value = Number(value);
      } else if (itemField.type === "select" && itemField.valueType !== "string" && value !== "" && value !== null) {
        value = Number(value);
      } else if (itemField.type === "time" && value && value.length === 5) {
        value = `${value}:00`;
      }
      payload[itemField.key] = value;
    }

    setSaving(true);
    try {
      if (editing) {
        await resource.service.update(editing, payload);
        setNotice("Zmiany zostały zapisane.");
      } else {
        await resource.service.create(payload);
        setNotice("Rekord został dodany.");
      }
      const { data } = await resource.service.getAll();
      setItems(Array.isArray(data) ? data : []);
      resetForm();
    } catch (error) {
      setErrorMessage(apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    const label = displayName(item) || resource.keyFields.map((key) => item[key]).join(" / ");
    if (!window.confirm(`Czy na pewno usunąć rekord „${label}”?`)) return;
    setErrorMessage("");
    setNotice("");
    try {
      await resource.service.remove(item);
      setItems((current) => current.filter((entry) =>
        !resource.keyFields.every((key) => String(entry[key]) === String(item[key])),
      ));
      setNotice("Rekord został usunięty.");
      if (editing && resource.keyFields.every((key) => String(editing[key]) === String(item[key]))) resetForm();
    } catch (error) {
      setErrorMessage(apiErrorMessage(error));
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{resource.group}</p>
          <h1>{resource.title}</h1>
          <p className="page-subtitle">Zarządzaj danymi w systemie placówki.</p>
        </div>
        <span className="soft-badge">{items.length} {items.length === 1 ? "rekord" : "rekordów"}</span>
      </div>

      {errorMessage && <div className="alert alert-error" role="alert">{errorMessage}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      <div className={`crud-layout ${canManage ? "" : "crud-layout-readonly"}`}>
        {canManage && (
          <section className="panel form-panel" aria-labelledby="record-form-title">
            <div className="panel-heading">
              <div>
                <h2 id="record-form-title">{editing ? "Edytuj rekord" : "Dodaj rekord"}</h2>
                <p>Pola oznaczone * są wymagane.</p>
              </div>
              {editing && <button className="button button-quiet button-small" type="button" onClick={resetForm}>Anuluj</button>}
            </div>
            <form className="crud-form" onSubmit={submit}>
              <div className="field-grid">
                {activeFields.map((itemField) => (
                  <FormField
                    key={itemField.key}
                    field={itemField}
                    value={form[itemField.key]}
                    onChange={handleChange}
                    options={options[itemField.key] || []}
                    optionError={optionErrors[itemField.key]}
                    idPrefix={resource.key}
                  />
                ))}
              </div>
              <div className="form-actions">
                <button className="button button-primary" type="submit" disabled={saving}>
                  {saving ? "Zapisywanie…" : "Zapisz"}
                </button>
                {editing && <button className="button button-quiet" type="button" onClick={resetForm}>Anuluj</button>}
              </div>
            </form>
          </section>
        )}

        <section className="panel table-panel" aria-labelledby="records-title">
          <div className="panel-heading table-heading">
            <div>
              <h2 id="records-title">Lista rekordów</h2>
              <p>{loading ? "Pobieranie danych z API…" : `Widocznych: ${visibleItems.length} z ${items.length}`}</p>
            </div>
            <label className="table-search">
              <span className="sr-only">Filtruj rekordy</span>
              <span aria-hidden="true">⌕</span>
              <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filtruj…" />
            </label>
          </div>
          {loading ? (
            <div className="table-state" role="status">Ładowanie rekordów…</div>
          ) : visibleItems.length === 0 ? (
            <div className="table-state">
              <span className="empty-icon" aria-hidden="true">▤</span>
              <strong>{items.length ? "Brak wyników filtrowania" : "Brak rekordów"}</strong>
              <span>{items.length ? "Zmień treść wyszukiwania." : "Dane pojawią się tutaj po dodaniu pierwszego wpisu."}</span>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    {columns.map((itemField) => <th key={itemField.key} scope="col">{itemField.label}</th>)}
                    {canManage && <th className="actions-heading" scope="col">Akcje</th>}
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.map((item) => {
                    const rowKey = resource.keyFields.map((key) => item[key]).join("-");
                    return (
                      <tr key={rowKey}>
                        {columns.map((itemField) => (
                          <td key={itemField.key}>{formatValue(item[itemField.key], itemField, options[itemField.key])}</td>
                        ))}
                        {canManage && (
                          <td className="row-actions">
                            <button className="button button-quiet button-small" type="button" onClick={() => startEdit(item)} aria-label={`Edytuj ${displayName(item) || `rekord ${rowKey}`}`}>Edytuj</button>
                            <button className="button button-danger button-small" type="button" onClick={() => remove(item)} aria-label={`Usuń ${displayName(item) || `rekord ${rowKey}`}`}>Usuń</button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
