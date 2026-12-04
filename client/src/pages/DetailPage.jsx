import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { api, fullCoverUrl } from "../api/client";
import { TYPE_LABELS, STATUS_LABELS, ANALYSIS_LABELS, SOURCE_LABELS } from "../constants/labels";
import WorkCard from "../components/WorkCard";

export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  // Определяем scope (catalog или private) по URL
  const isPrivate = location.pathname.startsWith("/private/");
  const endpoint = isPrivate ? `/me/private-works/${id}` : `/works/${id}`;

  const [data, setData] = useState(null);
  const [similar, setSimilar] = useState(null);
  
  const [status, setStatus] = useState("planned");
  const [rating, setRating] = useState("");
  const [liked, setLiked] = useState("");
  const [disliked, setDisliked] = useState("");
  const [comment, setComment] = useState("");

  const loadDetail = async () => {
    try {
      const res = await api(endpoint);
      setData(res);
      if (res.entry) {
        setStatus(res.entry.status);
        setRating(res.entry.rating || "");
        setLiked(res.entry.liked || "");
        setDisliked(res.entry.disliked || "");
        setComment(res.entry.comment || "");
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => { 
    loadDetail(); 
    setSimilar(null); // сброс похожих при переходе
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

  const findSimilar = async () => {
    try {
      const simEndpoint = isPrivate ? `/me/private-works/${id}/similar` : `/works/${id}/similar`;
      const res = await api(simEndpoint);
      setSimilar(res.items || []);
    } catch (e) { alert(e.message); }
  };

  if (!data) return <div style={{ textAlign: "center", padding: 40 }}>Загрузка...</div>;
  const { work, entry } = data;

  return (
    <div style={{ maxWidth: 780, margin: "0 auto" }}>
      <button className="btn ghost small" onClick={() => navigate(-1)}>← Назад</button>
      
      <div className="panel" style={{ marginTop: 12 }}>
        <h2 style={{ textAlign: "center" }}>{work.title}</h2>
        <div className="detail-top">
          {work.cover_url ? <img className="detail-cover" src={fullCoverUrl(work.cover_url)} alt="" /> : <div className="detail-cover" />}
          <div style={{ flex: 1 }}>
            <div className="meta" style={{ marginBottom: 12 }}>
              <span>Тип:</span><span>{TYPE_LABELS[work.type] || work.type}</span>
              <span>Год:</span><span>{work.year ?? "—"}</span>
              <span>Жанры:</span><span>{(work.genres || []).map(g => g.name).join(", ") || "—"}</span>
              <span>Страна:</span><span>{work.country ?? "—"}</span>
              {work.author && <><span>Автор:</span><span>{work.author}</span></>}
            </div>
            <div className="muted" style={{ marginBottom: 4 }}>Описание</div>
            <p style={{ margin: 0 }}>{work.description || "Нет описания"}</p>
          </div>
        </div>

        <h3 style={{ textAlign: "center", marginTop: 24 }}>Рецензия</h3>
        {entry ? (
          <div className="form-grid">
            <label className="muted">Статус
              <select value={status} onChange={e => setStatus(e.target.value)}>
                {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="muted">Оценка
              <select value={rating} onChange={e => setRating(e.target.value)}>
                <option value="">Без оценки</option>
                {[1,2,3,4,5].map(n => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
              </select>
            </label>
            <textarea rows="2" placeholder="Что понравилось" value={liked} onChange={e => setLiked(e.target.value)} />
            <textarea rows="2" placeholder="Что не понравилось" value={disliked} onChange={e => setDisliked(e.target.value)} />
            <textarea rows="2" placeholder="Комментарий" value={comment} onChange={e => setComment(e.target.value)} />
            
            <div className="muted">
              Статус анализа: <b>{ANALYSIS_LABELS[entry.analysis?.status] || "нет"}</b> · 
              Источник: <b>{SOURCE_LABELS[entry.effective_source] || "нет"}</b>
            </div>

            <div className="row">
              <button className="btn" onClick={saveReview}>Сохранить рецензию</button>
              <button className="btn ghost" style={{ borderColor: "var(--danger)", color: "#ffd0d0" }} onClick={async () => {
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

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
          <button className="btn" onClick={findSimilar}>Найти похожие</button>
        </div>
      </div>

      {similar && (
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Похожие произведения ({similar.length})</h3>
          <div className="grid">
            {similar.map(it => (
              <WorkCard
                key={it.work.id}
                work={it.work}
                reasonText={it.reason?.text}
                onOpen={() => navigate(`/work/${it.work.id}`)}
              />
            ))}
            {similar.length === 0 && <p className="muted">Похожих не найдено</p>}
          </div>
        </div>
      )}
    </div>
  );
}