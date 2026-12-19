import { useState } from "react";
import LibraryNav from "../components/LibraryNav";
import useResource from "../api/useResource";
import { STATUS_LABELS, TYPE_LABELS } from "../constants/labels";

function Breakdown({ title, rows, total }) {
  return (
    <section>
      <h2>{title}</h2>
      <dl className="statistics-list">
        {rows.map(([label, count]) => <div key={label} style={{ "--share": `${100 * count / total}%` }}><dt>{label}</dt><dd>{count}</dd></div>)}
      </dl>
    </section>
  );
}

export default function StatisticsPage() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [period, setPeriod] = useState("");
  const { data, error, loading } = useResource(`/me/library/statistics${period}`);
  const rated = Object.entries(data?.by_rating || {});
  const votes = rated.reduce((sum, [, count]) => sum + count, 0);
  const average = votes ? (rated.reduce((sum, [rating, count]) => sum + Number(rating) * count, 0) / votes)
    .toLocaleString("ru-RU", { maximumFractionDigits: 1 }) : "—";

  function apply(event) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (start) query.set("start", start);
    if (end) query.set("end", end);
    setPeriod(query.size ? `?${query}` : "");
  }

  return (
    <div className="diary-page stats-page">
      <h1>Статистика библиотеки</h1>
      <LibraryNav />
      <form className="statistics-filters" onSubmit={apply}>
        <label>Добавлено с<input type="date" value={start} max={end || undefined} onChange={event => setStart(event.target.value)} /></label>
        <label>Добавлено по<input type="date" value={end} min={start || undefined} onChange={event => setEnd(event.target.value)} /></label>
        <div className="row">
          <button className="btn">Применить</button>
          <button className="btn ghost" type="button" onClick={() => { setStart(""); setEnd(""); setPeriod(""); }}>Сбросить</button>
        </div>
      </form>
      {loading && <p role="status">Загрузка…</p>}
      {error && <p role="alert">{error}</p>}
      {data && (data.total === 0 ? <p>За выбранный период записей нет.</p> : <>
        <dl className="stats-summary">
          <div><dt>Всего произведений</dt><dd>{data.total}</dd></div>
          <div><dt>Завершено</dt><dd>{data.by_status.completed || 0}</dd></div>
          <div><dt>Средняя оценка</dt><dd>{average}{votes > 0 && <small> / 5</small>}</dd></div>
        </dl>
        <div className="statistics-grid">
          <Breakdown title="По типам" total={data.total} rows={Object.entries(data.by_type).sort((a,b) => b[1] - a[1]).map(([type, count]) => [TYPE_LABELS[type] || type, count])} />
          <Breakdown title="По статусам" total={data.total} rows={Object.entries(data.by_status).map(([status, count]) => [STATUS_LABELS[status] || status, count])} />
          <Breakdown title="По оценкам" total={data.total} rows={Object.entries(data.by_rating).map(([rating, count]) => [`${rating} из 5`, count])} />
        </div>
      </>)}
    </div>
  );
}
