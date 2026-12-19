import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";

const LIMIT = 30;

export default function RecommendationsPage() {
  const [data, setData] = useState({ items: [], mode: "", total: 0 });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [filters, setFilters] = useState({
    search: "", typeFilter: "", genreFilter: "", sortFilter: "", showFilters: false, apply: 0
  });
  const navigate = useNavigate();

  const loadRecommendations = async (targetPage = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("q", filters.search);
      if (filters.typeFilter) params.append("types", filters.typeFilter);
      if (filters.genreFilter) params.append("genre_ids", filters.genreFilter);
      if (filters.sortFilter) params.set("sort", filters.sortFilter);
      
      params.set("limit", LIMIT);
      params.set("offset", (targetPage - 1) * LIMIT);

      const res = await api(`/me/recommendations?${params.toString()}`);
      
      // Предполагается, что бэкенд возвращает { items, total, mode }
      setData(res);
      
      if (res.total !== undefined) {
        setTotalPages(Math.ceil(res.total / LIMIT));
      } else {
        setTotalPages(targetPage + (res.items.length === LIMIT ? 1 : 0));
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
    loadRecommendations(1); 
  }, [filters.apply]);

  const addToLib = async (id) => {
    try {
      await api("/me/library", {
        method: "POST",
        body: JSON.stringify({ work_id: id, status: "planned" }),
      });
      loadRecommendations(page); 
    } catch (e) { alert(e.message); }
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="pagination">
        <button className="btn ghost small" disabled={page === 1 || loading} onClick={() => loadRecommendations(page - 1)}>
          ← Назад
        </button>
        <span className="muted" style={{ margin: "0 15px" }}>Страница {page} из {totalPages}</span>
        <button className="btn ghost small" disabled={page === totalPages || loading} onClick={() => loadRecommendations(page + 1)}>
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
          placeholder="Поиск в рекомендациях..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && setFilters({ ...filters, apply: Date.now() })}
        />
        <button className="btn" onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}>Фильтры</button>
      </div>

      {filters.showFilters && <FilterPanel mode="recommendations" filters={filters} setFilters={setFilters} />}
      
      {loading ? (
        <p className="muted" style={{ textAlign: "center" }}>Загрузка...</p>
      ) : (
        <>
          <p className="muted" style={{ maxWidth: 720, margin: "0 auto 16px" }}>
            {data.mode === "personal" ? "Персональные рекомендации" : "Общая подборка"} ({data.total || 0})
          </p>

          <div className="grid">
            {data.items.map(item => (
              <WorkCard
                key={item.work.id}
                work={item.work}
                reasonText={item.reason?.text}
                onOpen={() => navigate(`/work/${item.work.id}`)}
                actionHtml={
                  <button className="btn small" onClick={() => addToLib(item.work.id)}>В библиотеку</button>
                }
              />
            ))}
          </div>
        </>
      )}

      {!loading && renderPagination()}
    </>
  );
}