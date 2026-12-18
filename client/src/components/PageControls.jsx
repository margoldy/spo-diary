export const PAGE_SIZE = 20;

export default function PageControls({ offset, total, onChange }) {
  if (total <= PAGE_SIZE && offset === 0) return null;
  return (
    <div className="row pagination" aria-label="Страницы">
      <button className="btn ghost small" disabled={!offset} onClick={() => onChange(Math.max(0, offset - PAGE_SIZE))}>
        Назад
      </button>
      <span className="muted">{offset < total ? `${offset + 1}–${Math.min(offset + PAGE_SIZE, total)} из ${total}` : `Всего ${total}`}</span>
      <button className="btn ghost small" disabled={offset + PAGE_SIZE >= total} onClick={() => onChange(offset + PAGE_SIZE)}>
        Дальше
      </button>
    </div>
  );
}
