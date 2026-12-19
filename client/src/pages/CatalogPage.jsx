import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, workPath } from "../api/client";
import useBrowsePage from "../api/useBrowsePage";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";
import PageControls from "../components/PageControls";
import { STATUS_LABELS } from "../constants/labels";

export default function CatalogPage() {
  const { data, error, loading, filters, setFilters, offset, setOffset, reload } = useBrowsePage("/works");
  const [adding, setAdding] = useState(false);
  const [failure, setFailure] = useState("");
  const navigate = useNavigate();

  const addToLib = async (id) => {
    setAdding(true);
    setFailure("");
    try {
      await api("/me/library", {
        method: "POST",
        body: JSON.stringify({ work_id: id, status: "planned" }),
      });
      reload();
    } catch (error) {
      setFailure(error.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <div className="search-row">
        <input
          className="search"
          placeholder="Поиск по названию (Enter)..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          aria-label="Поиск по названию"
          onKeyDown={(e) => e.key === "Enter" && setFilters({ ...filters, apply: filters.apply + 1 })}
        />
        <button className="btn" onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}>Фильтры</button>
      </div>
      
      {filters.showFilters && <FilterPanel mode="catalog" filters={filters} setFilters={setFilters} />}
      {loading && <p role="status">Загрузка…</p>}
      {(error || failure) && <p role="alert">{error || failure}</p>}
      {data?.total === 0 && <p className="muted">Произведений не найдено.</p>}

      <div className="grid">
        {data?.items.map(w => {
          const inLib = w.library ? STATUS_LABELS[w.library.status] : null;
          return (
            <WorkCard
              key={w.id}
              work={w}
              badgeText={inLib}
              onOpen={() => navigate(workPath(w))}
              actionHtml={!inLib && (
                <button className="btn small" disabled={adding} onClick={() => addToLib(w.id)}>
                  В библиотеку
                </button>
              )}
            />
          );
        })}
      </div>
      {data && <PageControls offset={offset} total={data.total} onChange={setOffset} />}
    </>
  );
}
