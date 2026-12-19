import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import useResource from "../../api/useResource";
import { TYPE_LABELS } from "../../constants/labels";
import { useAuth } from "../../context/AuthContext";
import AdminSearch from "./AdminSearch";

const AGE_RATINGS = ["0+", "6+", "12+", "16+", "18+", "G", "PG", "PG-13", "R", "R+", "R18+"];
const EMPTY_FIELDS = { title: "", type: "book", author: "", year: "", country: "", age_rating: "", description: "" };

function WorkEditor({ initial }) {
  const [detail, setDetail] = useState(initial);
  const [fields, setFields] = useState(() => Object.fromEntries(
    Object.entries(EMPTY_FIELDS).map(([field, value]) => [field, initial?.work[field] ?? value])
  ));
  const [genreIds, setGenreIds] = useState(() => initial?.work.genres.map(genre => genre.id) || []);
  const [tags, setTags] = useState(() => initial?.work.tags || []);
  const [file, setFile] = useState(null);
  const [adaptation, setAdaptation] = useState(null);
  const [pending, setPending] = useState(false);
  const [section, setSection] = useState("card");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { genres } = useAuth();
  const work = detail?.work;
  const path = work ? `/admin/works/${work.id}` : "/admin/works";

  async function run(action, message) {
    setPending(true);
    setNotice("");
    setError("");
    try {
      await action();
      setNotice(message);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  function save(event) {
    event.preventDefault();
    run(async () => {
      const body = {
        ...fields,
        year: fields.year === "" ? null : Number(fields.year),
        age_rating: fields.age_rating || null,
        genre_ids: genreIds,
        tags: tags.map(tag => ({ tag_id: tag.id, is_main: tag.is_main })),
      };
      const saved = await api(path, { method: work ? "PUT" : "POST", body: JSON.stringify(body) });
      if (!work) navigate(`/admin/works/${saved.work.id}`, { replace: true });
      else setDetail(saved);
    }, "Произведение сохранено.");
  }

  function changeCover(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData();
    body.append("file", file);
    run(async () => {
      const cover = await api(`${path}/cover`, { method: "PUT", body });
      setDetail(previous => ({ ...previous, work: { ...previous.work, ...cover } }));
      form.reset();
      setFile(null);
    }, "Обложка обновлена.");
  }

  function removeCover() {
    run(async () => {
      await api(`${path}/cover`, { method: "DELETE" });
      setDetail(previous => ({ ...previous, work: { ...previous.work, cover_url: null } }));
    }, "Обложка удалена.");
  }

  function linkAdaptation() {
    run(async () => {
      setDetail(await api(`${path}/adaptations`, {
        method: "POST",
        body: JSON.stringify({ work_id: adaptation.id }),
      }));
      setAdaptation(null);
    }, "Адаптации связаны.");
  }

  function input(field, label, options = {}) {
    return (
      <label>{label}
        <input {...options} value={fields[field]} onChange={event => setFields({ ...fields, [field]: event.target.value })} />
      </label>
    );
  }

  return (
    <section className="admin-page">
      <Link to="/admin">← Админка</Link>
      <h1>{work ? work.title : "Новое произведение"}</h1>
      {work && <nav className="section-nav" aria-label="Разделы карточки">
        {[["card", "Карточка"], ["cover", "Обложка"], ["adaptations", "Адаптации"]].map(([key, label]) =>
          <button key={key} aria-pressed={section === key} onClick={() => setSection(key)}>{label}</button>)}
      </nav>}
      {notice && <p role="status" className="admin-notice">{notice}</p>}
      {error && <p role="alert" className="admin-error">{error}</p>}
      <section hidden={section !== "card"} className="panel admin-panel">
        <h2>Карточка произведения</h2>
        <form id="catalog-work-form" className="admin-fields" onSubmit={save}>
          {input("title", "Название", { required: true, maxLength: 300 })}
          <label>Тип
            <select value={fields.type} onChange={event => setFields({ ...fields, type: event.target.value })}>
              {Object.entries(TYPE_LABELS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          {input("author", fields.type === "movie" || fields.type === "series" ? "Режиссёр" : "Автор / создатели", { maxLength: 1000 })}
          {input("country", "Страна", { maxLength: 100 })}
          {input("year", "Год", { type: "number", min: 1, max: 9999 })}
          <label>Возрастное ограничение
            <select value={fields.age_rating} onChange={event => setFields({ ...fields, age_rating: event.target.value })}>
              <option value="">Не указано</option>
              {AGE_RATINGS.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="admin-wide">Описание
            <textarea rows={4} maxLength={10000} value={fields.description}
              onChange={event => setFields({ ...fields, description: event.target.value })} />
          </label>
        </form>
        <details className="admin-genres">
          <summary>Жанры ({genreIds.length})</summary>
          <div className="admin-checks">
            {genres.map(genre => (
              <label key={genre.id}>
                <input type="checkbox" checked={genreIds.includes(genre.id)}
                  onChange={event => setGenreIds(ids => event.target.checked ? [...ids, genre.id] : ids.filter(id => id !== genre.id))} />
                {genre.name}
              </label>
            ))}
          </div>
        </details>
        <h3>Признаки произведения</h3>
        {tags.length > 0 && (
          <ul className="admin-list">
            {tags.map(tag => (
              <li key={tag.id}>
                <span>{tag.name}</span>
                <div className="admin-actions">
                  <label className="admin-check">
                    <input type="checkbox" checked={tag.is_main} aria-label={`Основной признак «${tag.name}»`}
                      onChange={event => setTags(items => items.map(item => item.id === tag.id ? { ...item, is_main: event.target.checked } : item))} />
                    Основной
                  </label>
                  <button type="button" className="btn ghost small" aria-label={`Убрать «${tag.name}»`}
                    onClick={() => setTags(items => items.filter(item => item.id !== tag.id))}>Убрать</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <AdminSearch path="/tags" label="Поиск признака" omit={tags.map(tag => tag.id)} display={tag => tag.name}
          onSelect={tag => setTags(items => [...items, { ...tag, is_main: items.length === 0 }])} />
        <div className="admin-form-footer">
          <button className="btn" form="catalog-work-form" disabled={pending}>Сохранить произведение</button>
        </div>
      </section>
      {work && <>
        <section hidden={section !== "cover"} className="panel admin-panel">
          <h2>Обложка</h2>
          <div className="admin-cover">
            {work.cover_url && <img src={work.cover_url} alt={work.title} />}
            <form className="admin-search" onSubmit={changeCover}>
              <label>JPEG, PNG или WebP
                <input type="file" accept="image/jpeg,image/png,image/webp" required
                  onChange={event => setFile(event.target.files[0] || null)} />
              </label>
              <button className="btn" disabled={pending || !file}>Загрузить</button>
              {work.cover_url && <button className="btn ghost" type="button" disabled={pending} onClick={removeCover}>Убрать обложку</button>}
            </form>
          </div>
        </section>
        <section hidden={section !== "adaptations"} className="panel admin-panel">
          <h2>Адаптации</h2>
          {detail.adaptations.length === 0 ? <p className="muted">Связей пока нет.</p> : (
            <ul className="admin-list">
              {detail.adaptations.map(item => (
                <li key={item.id}>
                  <Link to={`/admin/works/${item.id}`}>{item.title}</Link>
                  <span className="muted">{TYPE_LABELS[item.type]}</span>
                </li>
              ))}
            </ul>
          )}
          <AdminSearch path="/works" label="Найти произведение для связи"
            omit={[work.id, ...detail.adaptations.map(item => item.id)]}
            display={item => [item.title, TYPE_LABELS[item.type], item.year].filter(Boolean).join(" · ")}
            onSelect={setAdaptation} />
          {adaptation && (
            <div className="admin-form-footer">
              <p>Связать с «{adaptation.title}»? Если у него есть группа, обе группы объединятся.</p>
              <button className="btn" disabled={pending} onClick={linkAdaptation}>Связать</button>
            </div>
          )}
          {detail.adaptations.length > 0 && (
            <div className="admin-form-footer">
              <button className="btn ghost" disabled={pending} onClick={() => run(async () => {
                setDetail(await api(`${path}/adaptations`, { method: "DELETE" }));
              }, "Произведение отвязано.")}>Отвязать эту карточку</button>
            </div>
          )}
        </section>
      </>}
    </section>
  );
}

export default function AdminWorkPage() {
  const { id } = useParams();
  const { data, error, loading } = useResource(id ? `/admin/works/${id}` : null);
  if (error) return <p role="alert">{error}</p>;
  if (loading) return <p role="status">Загрузка…</p>;
  return <WorkEditor key={id || "new"} initial={data} />;
}
