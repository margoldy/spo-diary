import { useState } from "react";
import { useNavigate } from "react-router-dom";
import LibraryNav from "../components/LibraryNav";
import { api, workPath } from "../api/client";
import useResource from "../api/useResource";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";
import PageControls from "../components/PageControls";
import ProgressForm, { progressLabel } from "../components/ProgressForm";
import { STATUS_LABELS, TYPE_LABELS } from "../constants/labels";

export default function LibraryPage() {
  const [filters, setFilters] = useState({
    search: "", typeFilter: "", genreFilter: "", statusFilter: "", sortFilter: "", showFilters: false, apply: 0
  });
  const [applied, setApplied] = useState(filters);
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [progressEntry, setProgressEntry] = useState(null);
  const [random, setRandom] = useState(undefined);
  const [choosing, setChoosing] = useState(false);
  const [randomError, setRandomError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [createError, setCreateError] = useState("");
  
  // Стейт для формы
  const [title, setTitle] = useState("");
  const [type, setType] = useState("movie");
  const [author, setAuthor] = useState("");
  const [year, setYear] = useState("");
  
  const navigate = useNavigate();
  const categoryParams = new URLSearchParams();
  if (applied.typeFilter) categoryParams.set("types", applied.typeFilter);
  if (applied.genreFilter) categoryParams.set("genre_ids", applied.genreFilter);
  const query = new URLSearchParams(categoryParams);
  if (applied.search) query.set("q", applied.search);
  if (applied.statusFilter) query.set("statuses", applied.statusFilter);
  if (applied.sortFilter) query.set("sort", applied.sortFilter);
  query.set("offset", offset);
  const library = useResource(`/me/library?${query}`, revision);

  function changeFilters(next) {
    setFilters(next);
    if (next.apply !== filters.apply) {
      setApplied(next);
      setOffset(0);
    }
  }

  async function pickRandom() {
    setChoosing(true);
    setRandomError("");
    try {
      setRandom(await api(`/me/library/random?${categoryParams}`));
    } catch (error) {
      setRandomError(error.message);
    } finally {
      setChoosing(false);
    }
  }

  const createPrivate = async () => {
    setCreateError("");
    try {
      await api("/me/private-works", {
        method: "POST",
        body: JSON.stringify({ title, type, author: author || null, year: year ? Number(year) : null }),
      });
      setShowAddForm(false);
      setTitle(""); setAuthor(""); setYear("");
      setOffset(0);
      setRevision(value => value + 1);
    } catch (e) { setCreateError(e.message); }
  };

  return (
    <section className="diary-page">
      <div className="page-heading"><h1>Моя библиотека</h1>
        <button className="btn" aria-expanded={showAddForm} onClick={() => { setShowAddForm(!showAddForm); setCreateError(""); }}>Добавить своё произведение</button>
      </div>
      <LibraryNav />
      <div className="search-row">
        <input
          className="search"
          placeholder="Поиск в библиотеке..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          aria-label="Поиск в библиотеке"
          onKeyDown={(e) => e.key === "Enter" && changeFilters({ ...filters, apply: filters.apply + 1 })}
        />
        <button className="btn" onClick={() => changeFilters({ ...filters, showFilters: !filters.showFilters })}>Фильтры</button>
        <button className="btn ghost" disabled={choosing} onClick={pickRandom}>Случайное из запланированного</button>
      </div>

      {filters.showFilters && <FilterPanel mode="library" filters={filters} setFilters={changeFilters} />}

      {(random !== undefined || randomError) && (
        <section className="panel" aria-label="Случайное произведение">
          <div className="row">
            <h2>Случайное из запланированного</h2>
            <button className="btn ghost small" onClick={() => { setRandom(undefined); setRandomError(""); }}>Закрыть</button>
          </div>
          {randomError && <p role="alert">{randomError}</p>}
          {random && <WorkCard work={random.work} onOpen={() => navigate(workPath(random.work))} />}
          {random === null && <p role="status">В запланированном нет произведений с такими фильтрами.</p>}
          <button className="btn ghost small" disabled={choosing} onClick={pickRandom}>Выбрать ещё раз</button>
        </section>
      )}

      {showAddForm && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <h2>Новое личное произведение</h2>
          <form className="form-grid private-create" onSubmit={e => { e.preventDefault(); createPrivate(); }}>
            <label>Название<input autoFocus required maxLength={300} value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label>Тип<select value={type} onChange={e => setType(e.target.value)}>
              {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
            <label>Автор / создатели<input maxLength={1000} value={author} onChange={e => setAuthor(e.target.value)} /></label>
            <label>Год<input type="number" min="1" max="9999" value={year} onChange={e => setYear(e.target.value)} /></label>
            <div className="row">
              <button className="btn" disabled={!title.trim()}>Создать</button>
              <button className="btn ghost" type="button" onClick={() => setShowAddForm(false)}>Отмена</button>
            </div>
            {createError && <p role="alert">{createError}</p>}
          </form>
        </div>
      )}

      {library.loading && <p role="status">Загрузка…</p>}
      {library.error && <p role="alert">{library.error}</p>}
      {library.data && <>
        {library.data.total === 0 && <p className="muted">Произведений не найдено.</p>}
        <div className="grid">
          {library.data.items.map(entry => (
            <div key={entry.id}>
              <WorkCard
                work={entry.work}
                badgeText={STATUS_LABELS[entry.status]}
                onOpen={() => navigate(workPath(entry.work))}
                actionHtml={<button className="btn ghost small" aria-expanded={progressEntry === entry.id}
                  onClick={() => setProgressEntry(progressEntry === entry.id ? null : entry.id)}>
                  {progressLabel(entry.progress)}
                </button>}
              />
              {progressEntry === entry.id && <ProgressForm entry={entry} onSaved={() => {
                setProgressEntry(null);
                setRevision(value => value + 1);
              }} />}
            </div>
          ))}
        </div>
        <PageControls offset={offset} total={library.data.total} onChange={setOffset} />
      </>}
    </section>
  );
}
