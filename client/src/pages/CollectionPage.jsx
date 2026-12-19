import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, workPath } from "../api/client";
import useResource from "../api/useResource";
import PageControls, { PAGE_SIZE } from "../components/PageControls";
import WorkSummary from "../components/WorkSummary";

function EntryPicker({ onAdd, saving, selected }) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const { data, error, loading } = useResource(`/me/library?${new URLSearchParams({ q: search, offset })}`);
  return (
    <section className="collection-picker">
      <h2>Добавить из библиотеки</h2>
      <form className="collection-form" onSubmit={event => {
        event.preventDefault();
        setSearch(input.trim());
        setOffset(0);
      }}>
        <label>Название произведения
          <input type="search" maxLength={200} value={input} onChange={event => setInput(event.target.value)} />
        </label>
        <button className="btn ghost">Найти</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Загрузка…</p>}
      {data && <>
        {data.total === 0 && <p>Произведений не найдено.</p>}
        <ul className="collection-list">
          {data.items.map(entry => <li key={entry.id}>
            <WorkSummary work={entry.work} />
            <button type="button" className="btn ghost small" disabled={saving || selected.has(entry.id)} onClick={() => onAdd(entry)}>
              {selected.has(entry.id) ? "В подборке" : "Добавить"}
            </button>
          </li>)}
        </ul>
        <PageControls offset={offset} total={data.total} onChange={setOffset} />
      </>}
    </section>
  );
}

function Collection({ id }) {
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState(null);
  const [picker, setPicker] = useState(false);
  const [added, setAdded] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const navigate = useNavigate();
  const endpoint = `/me/collections/${id}`;
  const { data, error, loading } = useResource(`${endpoint}?offset=${offset}`, revision);
  const collection = data?.collection;
  const shareUrl = collection?.share_token
    ? new URL(`/shared/collections/${collection.share_token}`, window.location.origin).href : "";

  async function change(path, method, { body, after, message = "" } = {}) {
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      await api(endpoint + path, { method, body: body && JSON.stringify(body) });
      after?.();
      setRevision(value => value + 1);
      setNotice(message);
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setNotice("Ссылка скопирована");
    } catch {
      setNotice("Выделите ссылку в поле и скопируйте вручную.");
    }
  }

  return (
    <div className="diary-page collection-detail">
      <Link to="/library/collections">← Личные подборки</Link>
      {loading && <p role="status">Загрузка…</p>}
      {(error || failure) && <p role="alert">{error || failure}</p>}
      {notice && <p role="status">{notice}</p>}
      {data && <>
        <h1>{collection.name}</h1>
        <div className="row">
          <button className="btn" onClick={() => setPicker(value => !value)} aria-expanded={picker}>
            {picker ? "Закрыть выбор" : "Добавить произведение"}
          </button>
          <button className="btn ghost" disabled={busy} onClick={() => {
            if (shareUrl) change("/share", "DELETE", { message: "Доступ по ссылке закрыт" });
            else change("/share", "PUT", { message: "Ссылка создана" });
          }}>{shareUrl ? "Закрыть доступ по ссылке" : "Поделиться"}</button>
          <details className="action-menu"><summary className="btn ghost">Ещё</summary>
            <div>
              <button onClick={e => { e.currentTarget.closest("details").open = false; setConfirmDelete(false); setDraft(collection.name); }}>Переименовать</button>
              <button onClick={e => { e.currentTarget.closest("details").open = false; setDraft(null); setConfirmDelete(true); }}>Удалить подборку</button>
            </div>
          </details>
        </div>
        {draft !== null && <form className="collection-form" onSubmit={event => {
          event.preventDefault();
          change("", "PATCH", { body: { name: draft.trim() }, after: () => setDraft(null) });
        }}>
          <label>Новое название
            <input autoFocus required maxLength={100} value={draft} onChange={event => setDraft(event.target.value)} />
          </label>
          <button className="btn" disabled={busy || !draft.trim()}>Сохранить</button>
          <button className="btn ghost" type="button" onClick={() => setDraft(null)}>Отмена</button>
        </form>}
        {confirmDelete && <div className="collection-picker">
          <p>Удалить подборку «{collection.name}»? Произведения останутся в библиотеке.</p>
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => change("", "DELETE", {
              after: () => navigate("/library/collections"),
            })}>Удалить</button>
            <button className="btn ghost" onClick={() => setConfirmDelete(false)}>Отмена</button>
          </div>
        </div>}
        {shareUrl && <div className="collection-form">
          <label>Ссылка на подборку
            <input readOnly value={shareUrl} onFocus={event => event.target.select()} />
          </label>
          <button className="btn ghost" onClick={copyLink}>Скопировать</button>
          <p className="muted">По ссылке видны произведения из общего каталога.</p>
        </div>}
      </>}
      {picker && <EntryPicker saving={busy || loading} selected={new Set([...added, ...(data?.items || []).map(entry => entry.id)])}
        onAdd={entry => change(`/entries/${entry.id}`, "PUT", { after: () => setAdded(ids => [...ids, entry.id]), message: `«${entry.work.title}» в подборке` })} />}
      {data && <>
        <h2>Состав подборки <small>{data.total}</small></h2>
        {data.total === 0 && <p>В подборке пока нет произведений.</p>}
        <ul className="collection-list">
          {data.items.map(entry => <li key={entry.id}>
            <Link to={workPath(entry.work)}><WorkSummary work={entry.work} /></Link>
            <button className="btn ghost small" disabled={busy} onClick={() => change(`/entries/${entry.id}`, "DELETE", {
              after: () => { setAdded(ids => ids.filter(id => id !== entry.id)); if (data.items.length === 1 && offset) setOffset(offset - PAGE_SIZE); },
            })}>Убрать из подборки</button>
          </li>)}
        </ul>
        <PageControls offset={offset} total={data.total} onChange={setOffset} />
      </>}
    </div>
  );
}

export default function CollectionPage() {
  const { id } = useParams();
  return <Collection key={id} id={id} />;
}
