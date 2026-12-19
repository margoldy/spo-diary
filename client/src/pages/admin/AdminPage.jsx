import { Link } from "react-router-dom";
import useBrowsePage from "../../api/useBrowsePage";
import PageControls from "../../components/PageControls";
import WorkSummary from "../../components/WorkSummary";
import { TYPE_LABELS } from "../../constants/labels";
import "./admin.css";

export default function AdminPage() {
  const { data, error, loading, filters, setFilters, offset, setOffset } = useBrowsePage("/works");

  function search(event) {
    event.preventDefault();
    setFilters({ ...filters, apply: filters.apply + 1 });
  }

  return (
    <section className="admin-page">
      <div className="admin-heading">
        <h1>Управление каталогом</h1>
        <div className="admin-actions">
          <Link className="btn ghost" to="/admin/references">Жанры и признаки</Link>
          <Link className="btn" to="/admin/new">Добавить произведение</Link>
        </div>
      </div>
      <div className="panel admin-panel">
        <form className="admin-search" role="search" onSubmit={search}>
          <label>Название
            <input type="search" placeholder="Поиск произведения" value={filters.search} onChange={event => setFilters({ ...filters, search: event.target.value })} />
          </label>
          <label>Тип произведения
            <select value={filters.typeFilter} onChange={event => {
              setFilters({ ...filters, typeFilter: event.target.value, apply: filters.apply + 1 });
            }}>
              <option value="">Все типы</option>
              {Object.entries(TYPE_LABELS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <button className="btn ghost">Найти</button>
        </form>
        {error && <p role="alert">{error}</p>}
        {loading && <p role="status">Загрузка…</p>}
        {data?.total === 0 && <p className="muted">Произведений не найдено.</p>}
        {data?.total > 0 && (
          <ul className="admin-list catalog-rows">
            {data.items.map(work => (
              <li key={work.id}>
                <Link aria-label={`Редактировать «${work.title}»`} to={`/admin/works/${work.id}`}>
                  <WorkSummary work={work} /><span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {data && <PageControls offset={offset} total={data.total} onChange={setOffset} />}
      </div>
    </section>
  );
}
