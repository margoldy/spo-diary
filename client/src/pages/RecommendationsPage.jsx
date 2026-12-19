import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, workPath } from "../api/client";
import useBrowsePage from "../api/useBrowsePage";
import WorkCard from "../components/WorkCard";
import FilterPanel from "../components/FilterPanel";
import PageControls, { PAGE_SIZE } from "../components/PageControls";
import MascotEmpty from "../components/MascotEmpty";

export default function RecommendationsPage() {
  const { data, error, loading, filters, setFilters, offset, setOffset, reload } = useBrowsePage("/me/recommendations");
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
      if (offset > 0 && data.items.length === 1) {
        setOffset(current => current === offset ? current - PAGE_SIZE : current);
      }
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
          placeholder="Поиск в рекомендациях..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          aria-label="Поиск в рекомендациях"
          onKeyDown={(e) => e.key === "Enter" && setFilters({ ...filters, apply: filters.apply + 1 })}
        />
        <button className="btn" onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}>Фильтры</button>
      </div>

      {filters.showFilters && <FilterPanel mode="recommendations" filters={filters} setFilters={setFilters} />}
      {loading && <p role="status">Загрузка…</p>}
      {(error || failure) && <p role="alert">{error || failure}</p>}
      {data && <p className="muted" style={{ maxWidth: 720, margin: "0 auto 16px" }}>
        {data.mode === "personal" ? "Персональные рекомендации" : "Общая подборка"} ({data.total})
      </p>}
      {data?.total === 0 && (
        <MascotEmpty mascot="recommendations">
          <p>Произведений не найдено.</p>
        </MascotEmpty>
      )}

      <div className="grid">
        {data?.items.map(item => (
          <WorkCard
            key={item.work.id}
            work={item.work}
            reasonText={item.reason?.text}
            onOpen={() => navigate(workPath(item.work))}
            actionHtml={
              <button className="btn small" disabled={adding} onClick={() => addToLib(item.work.id)}>В библиотеку</button>
            }
          />
        ))}
      </div>
      {data && <PageControls offset={offset} total={data.total} onChange={setOffset} />}
    </>
  );
}
