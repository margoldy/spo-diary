import { useState } from "react";
import useResource from "../../api/useResource";

export default function AdminSearch({ path, label, omit, onSelect, display }) {
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const { data, error, loading } = useResource(applied ? `${path}?q=${encodeURIComponent(applied)}` : null);
  const results = data?.items.filter(item => !omit.includes(item.id));

  return (
    <>
      <form className="admin-search" onSubmit={event => { event.preventDefault(); setApplied(query.trim()); }}>
        <label>{label}
          <input value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <button className="btn ghost" disabled={!query.trim()}>Найти</button>
      </form>
      {loading && <p role="status">Поиск…</p>}
      {error && <p role="alert">{error}</p>}
      {results?.length === 0 && <p className="muted">Подходящих результатов нет.</p>}
      {results?.length > 0 && (
        <ul className="admin-list">
          {results.map(item => (
            <li key={item.id}>
              <span>{display(item)}</span>
              <button type="button" className="btn ghost small" onClick={() => onSelect(item)}>Выбрать</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
