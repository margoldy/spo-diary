import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";
import { STATUS_LABELS } from "../constants/labels";

const LIMIT = 30;

export default function CatalogPage() {
  const [works, setWorks] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [filters, setFilters] = useState({
    search: "", typeFilter: "", genreFilter: "", sortFilter: "", showFilters: false, apply: 0
  });
  const navigate = useNavigate();

  const loadWorks = async (targetPage = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("q", filters.search);
      if (filters.typeFilter) params.append("types", filters.typeFilter);
      if (filters.genreFilter) params.append("genre_ids", filters.genreFilter);
      if (filters.sortFilter) params.set("sort", filters.sortFilter);
      
      params.set("limit", LIMIT);
      params.set("offset", (targetPage - 1) * LIMIT); 

      const data = await api(`/works?${params.toString()}`);
      
      setWorks(data.items || []);

      if (data.total !== undefined) {
        setTotalPages(Math.ceil(data.total / LIMIT));
      } else if (data.pages !== undefined) {
        setTotalPages(data.pages);
      } else {
        setTotalPages(targetPage + (data.items.length === LIMIT ? 1 : 0));
      }
      
      setPage(targetPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) { 
      console.error(e);
      if (e.message.includes("422")) {
        alert("Ошибка параметров пагинации. Проверьте CatalogQuery на бэкенде.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    loadWorks(1); 
  }, [filters.apply]);

  const addToLib = async (id) => {
    try {
      await api("/me/library", {
        method: "POST",
        body: JSON.stringify({ work_id: id, status: "planned" }),
      });
      loadWorks(page); 
    } catch (e) { alert(e.message); }
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    return (
      <div className="pagination">
        <button 
          className="btn ghost small" 
          disabled={page === 1 || loading}
          onClick={() => loadWorks(page - 1)}
        >
          ← Назад
        </button>
        
        <span className="muted" style={{ margin: "0 15px" }}>
          Страница {page} из {totalPages}
        </span>
        
        <button 
          className="btn ghost small" 
          disabled={page === totalPages || loading}
          onClick={() => loadWorks(page + 1)}
        >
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
          placeholder="Поиск по названию (Enter)..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && setFilters({ ...filters, apply: Date.now() })}
        />
        <button className="btn" onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}>
          Фильтры
        </button>
      </div>
      
      {filters.showFilters && <FilterPanel mode="catalog" filters={filters} setFilters={setFilters} />}

      {loading ? (
        <p className="muted" style={{ textAlign: "center" }}>Загрузка...</p>
      ) : (
        <div className="grid">
          {works.map(w => {
            const inLib = w.library ? STATUS_LABELS[w.library.status] : null;
            return (
              <WorkCard
                key={w.id}
                work={w}
                badgeText={inLib}
                onOpen={() => navigate(`/work/${w.id}`)}
                actionHtml={!inLib && (
                  <button className="btn small" onClick={() => addToLib(w.id)}>
                    В библиотеку
                  </button>
                )}
              />
            );
          })}
        </div>
      )}

      {!loading && renderPagination()}
    </>
  );
}