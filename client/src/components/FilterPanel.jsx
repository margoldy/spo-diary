import { TYPE_LABELS, STATUS_LABELS } from "../constants/labels";
import { useAuth } from "../context/AuthContext";

export default function FilterPanel({ mode, filters, setFilters }) {
  const { genres } = useAuth();

  const genreOptions = genres.map((g) => (
    <option key={g.id} value={g.id}>{g.name}</option>
  ));

  const typeOptions = Object.entries(TYPE_LABELS).map(([k, v]) => (
    <option key={k} value={k}>{v}</option>
  ));

  const sortOptions = mode === "library"
    ? [["", "По умолчанию (новые)"], ["title_asc", "По названию (А–Я)"], ["rating_desc", "По оценке"]]
    : mode === "recommendations"
    ? [["", "По соответствию"], ["title_asc", "По названию (А–Я)"], ["year_desc", "По году"]]
    : [["", "По названию (А–Я)"], ["year_desc", "По году"]];

  return (
    <div className="filters-box">
      <label className="muted">
        Тип
        <select value={filters.typeFilter} onChange={(e) => setFilters({ ...filters, typeFilter: e.target.value })}>
          <option value="">Все типы</option>
          {typeOptions}
        </select>
      </label>
      <label className="muted">
        Жанр
        <select value={filters.genreFilter} onChange={(e) => setFilters({ ...filters, genreFilter: e.target.value })}>
          <option value="">Все жанры</option>
          {genreOptions}
        </select>
      </label>
      {mode === "library" && (
        <label className="muted">
          Статус
          <select value={filters.statusFilter} onChange={(e) => setFilters({ ...filters, statusFilter: e.target.value })}>
            <option value="">Любой статус</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>
      )}
      <label className="muted">
        Сортировка
        <select value={filters.sortFilter} onChange={(e) => setFilters({ ...filters, sortFilter: e.target.value })}>
          {sortOptions.map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </label>
      <div className="row">
        <button className="btn small" onClick={() => setFilters({ ...filters, apply: Date.now() })}>Применить</button>
        <button className="btn ghost small" onClick={() => setFilters({ ...filters, search: "", typeFilter: "", genreFilter: "", statusFilter: "", sortFilter: "", apply: Date.now() })}>Сбросить</button>
      </div>
    </div>
  );
}