import { useState, useEffect } from "react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { api, fullCoverUrl, workPath } from "../api/client";
import useResource from "../api/useResource";
import { TYPE_LABELS, STATUS_LABELS, ANALYSIS_LABELS, SOURCE_LABELS } from "../constants/labels";
import WorkCard from "../components/WorkCard";
import PageControls from "../components/PageControls";
import ProgressForm from "../components/ProgressForm";

function WorkDetail({ id, isPrivate }) {
  const navigate = useNavigate();
  const endpoint = isPrivate ? `/me/private-works/${id}` : `/works/${id}`;

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [showSimilar, setShowSimilar] = useState(false);
  const [similarOffset, setSimilarOffset] = useState(0);
  const similar = useResource(showSimilar ? `${endpoint}/similar?offset=${similarOffset}` : null);
  
  const [status, setStatus] = useState("planned");
  const [rating, setRating] = useState("");
  const [liked, setLiked] = useState("");
  const [disliked, setDisliked] = useState("");
  const [comment, setComment] = useState("");

  const loadDetail = async (signal) => {
    try {
      const res = await api(endpoint, { signal });
      if (signal?.aborted) return;
      setData(res);
      if (res.entry) {
        setStatus(res.entry.status);
        setRating(res.entry.rating || "");
        setLiked(res.entry.liked || "");
        setDisliked(res.entry.disliked || "");
        setComment(res.entry.comment || "");
      }
      setError("");
    } catch (e) {
      if (!signal?.aborted) setError(e.message);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadDetail(controller.signal);
    return () => controller.abort();
  }, [id]);

  const saveReview = async () => {
    try {
      await api(`/me/library/${data.entry.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status, rating: rating ? Number(rating) : null,
          liked: liked || null, disliked: disliked || null, comment: comment || null,
          manual_tags: (liked || disliked || comment) ? [] : undefined
        }),
      });
      alert("Сохранено");
      loadDetail();
    } catch (e) { alert(e.message); }
  };

  if (!data) return error ? <p role="alert">{error}</p> : <p role="status">Загрузка…</p>;
  const { work, entry, adaptations = [] } = data;

  return (
    <div style={{ maxWidth: 780, margin: "0 auto" }}>
      <button className="btn ghost small" onClick={() => navigate(-1)}>← Назад</button>
      {error && <p role="alert">{error}</p>}
      
      <div className="panel" style={{ marginTop: 12 }}>
        <h2 style={{ textAlign: "center", marginTop: 5, }}>{work.title}</h2>
        <div className="detail-top">
          {work.cover_url ? <img className="detail-cover" src={fullCoverUrl(work.cover_url)} alt="" /> : <div className="detail-cover" />}
          <div style={{ flex: 1 }}>
            <div className="detail-meta" style={{ marginBottom: 12 }}>
              <span>Тип:</span><span>{TYPE_LABELS[work.type] || work.type}</span>
              <span>Год:</span><span>{work.year ?? "—"}</span>
              <span>Жанры:</span><span>{(work.genres || []).map(g => g.name).join(", ") || "—"}</span>
              <span>Страна:</span><span>{work.country ?? "—"}</span>
              {work.author && <><span>Автор:</span><span>{work.author}</span></>}
            </div>
            <div className="muted" style={{marginTop: 5, marginBottom: 4, fontSize: 17,}}>Описание</div>
            <p style={{ margin: 0, textAlign: "justify", fontSize: 17,}}>{work.description || "Нет описания"}</p>
          </div>
        </div>

        <h3 style={{ textAlign: "center", marginTop: 24 }}>Рецензия</h3>
        {entry ? (
          <div className="form-grid">
            <label className="muted review-title">Статус
              <select value={status} onChange={e => setStatus(e.target.value)}>
                {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="muted review-title">Оценка
              <select value={rating} onChange={e => setRating(e.target.value)}>
                <option value="">Без оценки</option>
                {[1,2,3,4,5].map(n => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
              </select>
            </label>
            <label className="muted review-title">Что понравилось
              <textarea className="review-field" rows="2" value={liked} onChange={e => setLiked(e.target.value)} />
            </label>
            <label className="muted review-title">Что не понравилось
              <textarea className="review-field" rows="2" value={disliked} onChange={e => setDisliked(e.target.value)} />
            </label>
            <label className="muted review-title">Комментарий
              <textarea className="review-field" rows="2" value={comment} onChange={e => setComment(e.target.value)} />
            </label>

            <div className="muted">
              Статус анализа: <b>{ANALYSIS_LABELS[entry.analysis?.status] || "нет"}</b> · 
              Источник: <b>{SOURCE_LABELS[entry.effective_source] || "нет"}</b>
            </div>

            <div className="row review-actions">
              <button className="btn" onClick={saveReview}>Сохранить рецензию</button>
              <button className="btn ghost" style={{ borderColor: "var(--danger)", color: "#e78eba" }} onClick={async () => {
                if (window.confirm("Удалить из библиотеки?")) {
                  await api(`/me/library/${entry.id}`, { method: "DELETE" });
                  navigate("/library");
                }
              }}>Удалить из библиотеки</button>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: "center" }}>
            <p className="muted">Произведение ещё не добавлено в библиотеку.</p>
            {!isPrivate && (
              <button className="btn" onClick={async () => {
                await api("/me/library", { method: "POST", body: JSON.stringify({ work_id: work.id, status: "planned" }) });
                loadDetail();
              }}>Добавить в библиотеку</button>
            )}
          </div>
        )}

        {entry && (
          <section className="progress-section">
            <h3>Прогресс</h3>
            <ProgressForm entry={{ ...entry, work }} onSaved={saved => setData(previous => ({
              ...previous, entry: { ...previous.entry, progress: saved.progress },
            }))} />
          </section>
        )}

        <div style={{ marginTop: 16 }}>
          <button className="btn" aria-expanded={showSimilar} onClick={() => setShowSimilar(previous => !previous)}>
            {showSimilar ? "Свернуть похожие" : "Найти похожие"}
          </button>
        </div>
      </div>

      {adaptations.length > 0 && (
        <section className="panel">
          <h2>Адаптации</h2>
          <ul className="adaptations-list">
            {adaptations.map(adaptation => <li key={adaptation.id}>
              <Link to={workPath(adaptation)}>
                {adaptation.cover_url && <img src={fullCoverUrl(adaptation.cover_url)} alt="" />}
                <span>{adaptation.title}<small>{TYPE_LABELS[adaptation.type] || adaptation.type}</small></span>
              </Link>
            </li>)}
          </ul>
        </section>
      )}

      {showSimilar && (
        <div className="panel">
          <h2>Похожие на «{work.title}»</h2>
          {similar.loading && <p role="status">Подбираем произведения…</p>}
          {similar.error && <p role="alert">{similar.error}</p>}
          {similar.data && <>
            <div className="grid">
            {similar.data.items.map(it => (
              <WorkCard
                key={it.work.id}
                work={it.work}
                reasonText={it.reason?.text}
                onOpen={() => navigate(workPath(it.work))}
              />
            ))}
            </div>
            {similar.data.total === 0 && <p className="muted">Похожих не найдено.</p>}
            <PageControls offset={similarOffset} total={similar.data.total} onChange={setSimilarOffset} />
          </>}
        </div>
      )}
    </div>
  );
}

export default function DetailPage() {
  const { id } = useParams();
  const { pathname } = useLocation();
  return <WorkDetail key={pathname} id={id} isPrivate={pathname.startsWith("/private/")} />;
}
