import { useState } from "react";
import { Link } from "react-router-dom";
import useResource from "../api/useResource";
import { STATUS_LABELS, TYPE_LABELS } from "../constants/labels";

function Breakdown({ title, rows }) {
  return (
    <section>
      <h2>{title}</h2>
      <dl className="statistics-list">
        {rows.map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
      </dl>
    </section>
  );
}

export default function StatisticsPage() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [period, setPeriod] = useState("");
  const { data, error, loading } = useResource(`/me/library/statistics${period}`);

  function apply(event) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (start) query.set("start", start);
    if (end) query.set("end", end);
    setPeriod(query.size ? `?${query}` : "");
  }

  return (
    <div className="panel library-panel">
      <Link to="/library">← Моя библиотека</Link>
      <h1>Статистика библиотеки</h1>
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
        <p className="statistics-total">Всего произведений <strong>{data.total}</strong></p>
        <div className="statistics-grid">
          <Breakdown title="По типам" rows={Object.entries(data.by_type).map(([type, count]) => [TYPE_LABELS[type] || type, count])} />
          <Breakdown title="По статусам" rows={Object.entries(data.by_status).map(([status, count]) => [STATUS_LABELS[status] || status, count])} />
          <Breakdown title="По оценкам" rows={Object.entries(data.by_rating).map(([rating, count]) => [`${rating} из 5`, count])} />
        </div>
      </>)}
    </div>
  );
}
