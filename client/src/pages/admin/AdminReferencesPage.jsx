import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import useResource from "../../api/useResource";
import PageControls from "../../components/PageControls";
import { useAuth } from "../../context/AuthContext";

function References({ kind }) {
  const [query, setQuery] = useState("");
  const [newName, setNewName] = useState("");
  const [applied, setApplied] = useState("");
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const { refreshGenres } = useAuth();
  const genres = kind === "genres";
  const filters = new URLSearchParams({ q: applied });
  if (!genres) filters.set("offset", offset);
  const { data, error, loading } = useResource(`/${kind}?${filters}`, revision);

  function search(event) {
    event.preventDefault();
    setApplied(query.trim());
    setOffset(0);
  }

  function edit(row) {
    setEditing(row);
    setName(row?.name ?? "");
    setNotice("");
    setFailure("");
  }

  async function save(event, row, value) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setFailure("");
    try {
      await api(`/admin/${kind}${row ? `/${row.id}` : ""}`, {
        method: row ? "PUT" : "POST",
        body: JSON.stringify({ name: value.trim() }),
      });
      setRevision(value => value + 1);
      setNotice(row ? "Название обновлено." : "Запись добавлена.");
      if (row) setEditing(null);
      else setNewName("");
      if (genres) await refreshGenres();
    } catch (error) {
      setFailure(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel admin-panel">
      <form className="admin-search" onSubmit={event => save(event, null, newName)}>
        <label>{genres ? "Новый жанр" : "Новый признак"}
          <input required maxLength={100} value={newName} onChange={event => setNewName(event.target.value)} />
        </label>
        <button className="btn" disabled={saving || !newName.trim()}>Добавить</button>
      </form>
      {notice && <p role="status">{notice}</p>}
      {(error || failure) && <p role="alert">{error || failure}</p>}
      <form className="admin-search admin-reference-search" onSubmit={search}>
        <label>Поиск по названию
          <input value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <button className="btn ghost">Найти</button>
      </form>
      {loading && <p role="status">Загрузка…</p>}
      {data?.items.length === 0 && <p className="muted">Совпадений нет.</p>}
      {data?.items.length > 0 && (
        <ul className="admin-list">
          {data.items.map(row => (
            <li key={row.id}>
              {editing?.id === row.id ? <form className="admin-search rename-row" onSubmit={event => save(event, row, name)}>
                <label>Новое название<input autoFocus required maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label>
                <button className="btn" disabled={saving || !name.trim()}>Сохранить</button>
                <button className="btn ghost" type="button" disabled={saving} onClick={() => edit(null)}>Отмена</button>
              </form> : <><span>{row.name}</span>
              <button className="btn ghost small" aria-label={`Переименовать «${row.name}»`}
                disabled={saving} onClick={() => edit(row)}>Переименовать</button></>}
            </li>
          ))}
        </ul>
      )}
      {!genres && data && <PageControls offset={offset} total={data.total} onChange={setOffset} />}
    </div>
  );
}

export default function AdminReferencesPage() {
  const [kind, setKind] = useState("genres");
  return (
    <section className="admin-page">
      <Link to="/admin">← Админка</Link>
      <h1>Жанры и признаки</h1>
      <div className="admin-actions admin-reference-tabs">
        <button className={`btn ${kind === "genres" ? "" : "ghost"}`}
          aria-pressed={kind === "genres"} onClick={() => setKind("genres")}>Жанры</button>
        <button className={`btn ${kind === "tags" ? "" : "ghost"}`}
          aria-pressed={kind === "tags"} onClick={() => setKind("tags")}>Признаки</button>
      </div>
      <References key={kind} kind={kind} />
    </section>
  );
}
