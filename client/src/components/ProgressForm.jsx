import { useState } from "react";
import { api } from "../api/client";

export function progressLabel(progress) {
  if (!progress) return "Указать прогресс";
  const unit = progress.unit === "chapter" ? "Глава" : "Серия";
  return `${unit} ${progress.current}${progress.total ? ` из ${progress.total}` : ""}`;
}

export default function ProgressForm({ entry, onSaved }) {
  const defaultUnit = ["anime", "series", "animated_series", "movie", "animated_movie"].includes(entry.work.type)
    ? "episode" : "chapter";
  const [unit, setUnit] = useState(entry.progress?.unit ?? defaultUnit);
  const [current, setCurrent] = useState(entry.progress?.current ?? "");
  const [total, setTotal] = useState(entry.progress?.total ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save(progress) {
    setSaving(true);
    setMessage("");
    try {
      const saved = await api(`/me/library/${entry.id}`, {
        method: "PATCH",
        body: JSON.stringify({ progress }),
      });
      if (!saved.progress) {
        setCurrent("");
        setTotal("");
      }
      onSaved(saved);
      setMessage(saved.progress ? "Прогресс сохранён" : "Прогресс сброшен");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form-grid progress-form" onSubmit={event => {
      event.preventDefault();
      if (total !== "" && Number(current) > Number(total)) {
        setMessage("Текущая глава или серия превышает общее количество");
        return;
      }
      save({ unit, current: Number(current), total: total === "" ? null : Number(total) });
    }}>
      {entry.progress && <div className="reading-progress">
        <strong>{progressLabel(entry.progress)}</strong>
        {entry.progress.total && <progress aria-label="Сохранённый прогресс" value={entry.progress.current} max={entry.progress.total} />}
      </div>}
      <div className="progress-fields">
        <label className="muted review-title">Единица учёта
          <select value={unit} onChange={event => setUnit(event.target.value)}>
            <option value="chapter">Глава</option>
            <option value="episode">Серия</option>
          </select>
        </label>
        <label className="muted review-title">Текущая {unit === "chapter" ? "глава" : "серия"}
          <input className="review-field" required type="number" min="0" max="2147483647" value={current} onChange={event => setCurrent(event.target.value)} />
        </label>
        <label className="muted review-title">Всего (необязательно)
          <input className="review-field" type="number" min="1" max="2147483647" value={total} onChange={event => setTotal(event.target.value)} />
        </label>
      </div>
      <div className="row review-actions">
        <button className="btn" disabled={saving}>Сохранить прогресс</button>
        {entry.progress && (
          <button
            className="btn ghost"
            type="button"
            disabled={saving}
            style={{ borderColor: "var(--danger)", color: "#e78eba" }}
            onClick={() => save(null)}
          >
            Сбросить прогресс
          </button>
        )}
      </div>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
