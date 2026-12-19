import { useState, useEffect } from "react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { api, fullCoverUrl, workPath } from "../api/client";
import useResource from "../api/useResource";
import { TYPE_LABELS, STATUS_LABELS, ANALYSIS_LABELS, SOURCE_LABELS } from "../constants/labels";
import WorkCard from "../components/WorkCard";
import PageControls from "../components/PageControls";
import ProgressForm from "../components/ProgressForm";
import PrivateWorkEditor from "../components/PrivateWorkEditor";
import Toast from "../components/Toast";

function WorkDetail({ id, isPrivate }) {
  const navigate = useNavigate();
  const endpoint = isPrivate ? `/me/private-works/${id}` : `/works/${id}`;

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [section, setSection] = useState("entry");
  const [similarOffset, setSimilarOffset] = useState(0);
  const similar = useResource(section === "similar" ? `${endpoint}/similar?offset=${similarOffset}` : null);
  
  const [status, setStatus] = useState("planned");
  const [rating, setRating] = useState("");
  const [liked, setLiked] = useState("");
  const [disliked, setDisliked] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [actionError, setActionError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const review = {
    liked: liked.trim() || null,
    disliked: disliked.trim() || null,
    comment: comment.trim() || null,
  };
  const reviewChanged = Object.entries(review).some(([field, value]) => value !== (data?.entry?.[field] ?? null));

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
    setActionError("");
    setNotice(null);
    setSaving(true);
    try {
      const saved = await api(`/me/library/${data.entry.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status, rating: rating ? Number(rating) : null,
          ...review,
          manual_tags: Object.values(review).some(Boolean) ? [] : undefined
        }),
      });
      setData(previous => ({ ...previous, entry: saved }));
      setNotice({ text: "Рецензия сохранена" });
    } catch (e) { setActionError(e.message); }
    finally { setSaving(false); }
  };

  async function deleteEntry() {
    setActionError("");
    setDeleting(true);
    try {
      await api(`/me/library/${data.entry.id}`, { method: "DELETE" });
      navigate("/library");
    } catch (e) {
      setActionError(e.message);
      setDeleting(false);
    }
  }

  if (!data) return error ? <p role="alert">{error}</p> : <p role="status">Загрузка…</p>;
  const { work, entry, adaptations = [] } = data;

  return (
    <div className="work-detail">
      <Toast notice={notice} onClose={setNotice} />
      <button className="btn ghost small" onClick={() => navigate(-1)}>← Назад</button>
      {error && <p role="alert">{error}</p>}
      
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="detail-top">
          {work.cover_url ? <img className="detail-cover" src={fullCoverUrl(work.cover_url)} alt="" /> : <div className="detail-cover" />}
          <div style={{ flex: 1 }}>
            <h1>{work.title}</h1>
            <div className="detail-meta" style={{ marginBottom: 12 }}>
              <span>Тип:</span><span>{TYPE_LABELS[work.type] || work.type}</span>
              <span>Год:</span><span>{work.year ?? "—"}</span>
              <span>Жанры:</span><span>{(work.genres || []).map(g => g.name).join(", ") || "—"}</span>
              <span>Страна:</span><span>{work.country ?? "—"}</span>
              {work.age_rating && <><span>Возраст:</span><span>{work.age_rating}</span></>}
              {work.author && <><span>Автор:</span><span>{work.author}</span></>}
            </div>
            <div className="muted" style={{marginTop: 5, marginBottom: 4, fontSize: 17,}}>Описание</div>
            <p style={{ margin: 0, textAlign: "justify", fontSize: 17,}}>{work.description || "Нет описания"}</p>
          </div>
        </div>

        {isPrivate && (editing
          ? <PrivateWorkEditor work={work} onUpdate={updated => setData(prev => ({ ...prev, work: updated }))}
              onClose={() => setEditing(false)} />
          : <button className="btn ghost" onClick={() => setEditing(true)}>Редактировать карточку</button>
        )}

      </div>
      <nav className="section-nav" aria-label="Разделы произведения">
        <button aria-pressed={section === "entry"} onClick={() => setSection("entry")}>Моя запись</button>
        <button aria-pressed={section === "similar"} onClick={() => setSection("similar")}>Похожие произведения</button>
        {adaptations.length > 0 && <button aria-pressed={section === "adaptations"} onClick={() => setSection("adaptations")}>Адаптации · {adaptations.length}</button>}
      </nav>
      <div className="panel" hidden={section !== "entry"}>
        <h2 className="detail-section-title">Моя рецензия</h2>
        {entry ? (
          <div className="form-grid review-editor">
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

            <div className="muted" role="status">
              {reviewChanged ? "Изменения в отзыве ещё не сохранены" : <>
                Статус анализа: <b>{ANALYSIS_LABELS[entry.analysis?.status] || "не запущен"}</b> ·{" "}
                Источник: <b>{SOURCE_LABELS[entry.effective_source] || "нет"}</b>
              </>}
            </div>

            <div className="row review-actions">
              <button className="btn" onClick={saveReview} disabled={saving || confirmDelete}>{saving ? "Сохранение…" : "Сохранить рецензию"}</button>
              <button className="btn ghost danger" aria-expanded={confirmDelete} disabled={saving || deleting}
                onClick={() => { setConfirmDelete(!confirmDelete); setActionError(""); }}>Удалить из библиотеки</button>
            </div>
            {confirmDelete && <div className="delete-confirmation">
              <p>{isPrivate ? "Удалить личную карточку вместе с отзывом и прогрессом?" : "Удалить запись вместе с отзывом и прогрессом?"}</p>
              <div className="row">
                <button className="btn ghost" disabled={deleting} onClick={() => { setConfirmDelete(false); setActionError(""); }}>Отмена</button>
                <button className="btn ghost danger" disabled={deleting} onClick={deleteEntry}>Удалить</button>
              </div>
            </div>}
            {actionError && <p role="alert">{actionError}</p>}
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

      </div>

      {section === "adaptations" && (
        <section className="panel">
          <h2>Адаптации</h2>
          <ul className="adaptations-list">
            {adaptations.map(adaptation => (
              <li key={adaptation.id} className="adaptation-item">
                <Link to={workPath(adaptation)} className="adaptation-link">
                  {adaptation.cover_url
                    ? <img className="adaptation-cover" src={fullCoverUrl(adaptation.cover_url)} alt="" />
                    : <div className="adaptation-cover" />}
                  <span className="adaptation-info">
                    <span className="adaptation-title">{adaptation.title}</span>
                    <small className="adaptation-type">
                      {TYPE_LABELS[adaptation.type] || adaptation.type}
                    </small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {section === "similar" && (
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
