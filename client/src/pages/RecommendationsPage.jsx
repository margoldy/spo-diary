import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";

export default function RecommendationsPage() {
  const [data, setData] = useState({ items: [], mode: "", total: 0 });
  const [filters, setFilters] = useState({
    search: "", typeFilter: "", genreFilter: "", sortFilter: "", showFilters: false, apply: 0
  });
  const navigate = useNavigate();

  const loadRecommendations = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("q", filters.search);
      if (filters.typeFilter) params.append("types", filters.typeFilter);
      if (filters.genreFilter) params.append("genre_ids", filters.genreFilter);
      if (filters.sortFilter) params.set("sort", filters.sortFilter);

      const res = await api(`/me/recommendations?${params.toString()}`);
      setData(res);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadRecommendations(); }, [filters.apply]);

  const addToLib = async (id) => {
    try {
      await api("/me/library", {
        method: "POST",
        body: JSON.stringify({ work_id: id, status: "planned" }),
      });
      loadRecommendations(); // Обновит карточки, возможно уберет их или изменит статус
    } catch (e) { alert(e.message); }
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
  );
}