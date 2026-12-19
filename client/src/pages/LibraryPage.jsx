import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, workPath } from "../api/client";
import useResource from "../api/useResource";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";
import PageControls from "../components/PageControls";
import MascotEmpty from "../components/MascotEmpty";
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
  const hasFilters = applied.search || applied.statusFilter || categoryParams.size > 0;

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
    try {
      await api("/me/private-works", {
        method: "POST",
        body: JSON.stringify({ title, type, author: author || null, year: year ? Number(year) : null }),
      });
      setShowAddForm(false);
      setTitle(""); setAuthor(""); setYear("");
      setOffset(0);
      setRevision(value => value + 1);
    } catch (e) { alert(e.message); }
  };

  return (
    <>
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
        <button className="btn" onClick={() => setShowAddForm(!showAddForm)}>+ Добавить</button>
      </div>
      <div className="row library-tools">
        <Link className="btn ghost" to="/library/collections">Подборки</Link>
        <Link className="btn ghost" to="/library/statistics">Статистика</Link>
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
          <h3 style={{ marginTop: 0 }}>Новое личное произведение</h3>
          <div className="form-grid">
            <input placeholder="Название" value={title} onChange={e => setTitle(e.target.value)} />
            <select value={type} onChange={e => setType(e.target.value)}>
              {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input placeholder="Автор / создатели" value={author} onChange={e => setAuthor(e.target.value)} />
            <input type="number" placeholder="Год" value={year} onChange={e => setYear(e.target.value)} />
            <div className="row">
              <button className="btn" onClick={createPrivate}>Создать</button>
              <button className="btn ghost" onClick={() => setShowAddForm(false)}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {library.loading && <p role="status">Загрузка…</p>}
      {library.error && <p role="alert">{library.error}</p>}
      {library.data && <>
        {library.data.total === 0 && (
          <MascotEmpty mascot="library">
            <p>{hasFilters ? "Произведений не найдено." : "В библиотеке пока пусто."}</p>
            {!hasFilters && <Link className="btn ghost small" to="/catalog">Открыть каталог</Link>}
          </MascotEmpty>
        )}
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
    </>
  );
}
