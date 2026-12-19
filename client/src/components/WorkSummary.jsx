import { TYPE_LABELS } from "../constants/labels";

export default function WorkSummary({ work }) {
  return <span className="work-summary">
    {work.cover_url
      ? <img src={work.cover_url} alt="" loading="lazy" />
      : <span aria-hidden="true" className="book-spine">{work.title.slice(0, 1)}</span>}
    <span><strong>{work.title}</strong><small>{[TYPE_LABELS[work.type], work.year, work.author].filter(Boolean).join(" · ")}</small></span>
  </span>;
}
