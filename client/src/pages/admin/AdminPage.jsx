import { Link } from "react-router-dom";
import useBrowsePage from "../../api/useBrowsePage";
import PageControls from "../../components/PageControls";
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
        <h1>Администрирование каталога</h1>
        <div className="admin-actions">
          <Link className="btn ghost" to="/admin/references">Жанры и признаки</Link>
          <Link className="btn" to="/admin/new">Добавить произведение</Link>
        </div>
      </div>
      <div className="panel admin-panel">
        <form className="admin-search" onSubmit={search}>
          <label>Название
            <input value={filters.search} onChange={event => setFilters({ ...filters, search: event.target.value })} />
          </label>
          <button className="btn ghost">Найти</button>
        </form>
        {error && <p role="alert">{error}</p>}
        {loading && <p role="status">Загрузка…</p>}
        {data?.total === 0 && <p className="muted">Произведений не найдено.</p>}
        {data?.total > 0 && (
          <ul className="admin-list">
            {data.items.map(work => (
              <li key={work.id}>
                <div>
                  <Link to={`/admin/works/${work.id}`}>{work.title}</Link>
                  <small>{[TYPE_LABELS[work.type], work.year].filter(Boolean).join(" · ")}</small>
                </div>
                <Link className="btn ghost small" aria-label={`Редактировать «${work.title}»`} to={`/admin/works/${work.id}`}>
                  Редактировать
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
