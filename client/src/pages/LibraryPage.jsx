import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";
import { STATUS_LABELS, TYPE_LABELS } from "../constants/labels";

const LIMIT = 30;

export default function LibraryPage() {
  const [entries, setEntries] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [filters, setFilters] = useState({
    search: "", typeFilter: "", genreFilter: "", statusFilter: "", sortFilter: "", showFilters: false, apply: 0
  });
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Стейт для формы добавления
  const [title, setTitle] = useState("");
  const [type, setType] = useState("movie");
  const [author, setAuthor] = useState("");
  const [year, setYear] = useState("");
  
  const navigate = useNavigate();

  const loadLibrary = async (targetPage = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("q", filters.search);
      if (filters.typeFilter) params.append("types", filters.typeFilter);
      if (filters.genreFilter) params.append("genre_ids", filters.genreFilter);
      if (filters.statusFilter) params.append("statuses", filters.statusFilter);
      if (filters.sortFilter) params.set("sort", filters.sortFilter);
      
      params.set("limit", LIMIT);
      params.set("offset", (targetPage - 1) * LIMIT);

      const data = await api(`/me/library?${params.toString()}`);
      
      setEntries(data.items || []);
      
      if (data.total !== undefined) {
        setTotalPages(Math.ceil(data.total / LIMIT));
      } else {
        setTotalPages(targetPage + (data.items.length === LIMIT ? 1 : 0));
      }
      
      setPage(targetPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) { 
      console.error(e); 
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    loadLibrary(1); 
  }, [filters.apply]);

  const createPrivate = async () => {
    try {
      await api("/me/private-works", {
        method: "POST",
        body: JSON.stringify({ title, type, author: author || null, year: year ? Number(year) : null }),
      });
      setShowAddForm(false);
      setTitle(""); setAuthor(""); setYear("");
      loadLibrary(1);
    } catch (e) { alert(e.message); }
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="pagination">
        <button className="btn ghost small" disabled={page === 1 || loading} onClick={() => loadLibrary(page - 1)}>
          ← Назад
        </button>
        <span className="muted" style={{ margin: "0 15px" }}>Страница {page} из {totalPages}</span>
        <button className="btn ghost small" disabled={page === totalPages || loading} onClick={() => loadLibrary(page + 1)}>
          Вперед →
        </button>
      </div>
    );
  };

  return (
    <>
      <div className="search-row">
        <input
          className="search"
          placeholder="Поиск в библиотеке..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && setFilters({ ...filters, apply: Date.now() })}
        />
        <button className="btn" onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}>Фильтры</button>
        <button className="btn" onClick={() => setShowAddForm(!showAddForm)}>+ Добавить</button>
      </div>
      
      {filters.showFilters && <FilterPanel mode="library" filters={filters} setFilters={setFilters} />}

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

      {loading ? (
        <p className="muted" style={{ textAlign: "center" }}>Загрузка...</p>
      ) : (
        <div className="grid">
          {entries.map(entry => (
            <WorkCard
              key={entry.id}
              work={entry.work}
              badgeText={STATUS_LABELS[entry.status] || entry.status}
              onOpen={() => navigate(entry.work.scope === "private" ? `/private/${entry.work.id}` : `/work/${entry.work.id}`)}
            />
          ))}
        </div>
      )}

      {!loading && renderPagination()}
    </>
  );
}