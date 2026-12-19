import { TYPE_LABELS } from "../constants/labels";
import { fullCoverUrl } from "../api/client";

export default function WorkCard({ work, badgeText, reasonText, actionHtml, onOpen }) {
  const genres = (work.genres || []).map((g) => g.name).join(", ") || "—";
  const cov = fullCoverUrl(work.cover_url);

  return (
    <div className="card" onClick={onOpen}>
      {cov ? <img className="cover" src={cov} alt={work.title} /> : <div className="cover"></div>}
      <div className="card-body">
        <div>
          <h3 className="card-title">
            {onOpen ? (
              <button
                className="card-title-link"
                onClick={event => {
                  event.stopPropagation();
                  onOpen();
                }}
              >
                {work.title}
              </button>
            ) : work.title}
          </h3>
          {reasonText && <div className="muted" style={{ marginBottom: 6, color: "var(--accent)" }}>{reasonText}</div>}
          <div className="meta">
            <span>Тип:</span><span>{TYPE_LABELS[work.type] || work.type}</span>
            {work.author && <><span>Создатели:</span><span>{work.author}</span></>}
            <span>Год выхода:</span><span>{work.year ?? "—"}</span>
            <span>Жанры:</span><span>{genres}</span>
          </div>
        </div>
        <div className="card-footer">
          {badgeText && <span className="badge">{badgeText}</span>}
          {actionHtml && <span className="card-action" onClick={e => e.stopPropagation()}>{actionHtml}</span>}
        </div>
      </div>
    </div>
  );
}