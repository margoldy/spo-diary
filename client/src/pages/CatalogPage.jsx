import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";
import { STATUS_LABELS } from "../constants/labels";

export default function CatalogPage() {
  const [works, setWorks] = useState([]);
  const [filters, setFilters] = useState({
    search: "", typeFilter: "", genreFilter: "", sortFilter: "", showFilters: false, apply: 0
  });
  const navigate = useNavigate();

  const loadWorks = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("q", filters.search);
      if (filters.typeFilter) params.append("types", filters.typeFilter);
      if (filters.genreFilter) params.append("genre_ids", filters.genreFilter);
      if (filters.sortFilter) params.set("sort", filters.sortFilter);

      const data = await api(`/works?${params.toString()}&limit=30`);
      setWorks(data.items || []);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadWorks(); }, [filters.apply]);

  const addToLib = async (id) => {
    try {
      await api("/me/library", {
        method: "POST",
        body: JSON.stringify({ work_id: id, status: "planned" }),
      });
      loadWorks();
    } catch (e) { alert(e.message); }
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
        <button className="btn" onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}>Фильтры</button>
      </div>
      
      {filters.showFilters && <FilterPanel mode="catalog" filters={filters} setFilters={setFilters} />}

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
    </>
  );
}