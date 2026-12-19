import { useState } from "react";
import { api } from "../api/client";
import useResource from "../api/useResource";
import { TYPE_LABELS } from "../constants/labels";

export default function PrivateWorkEditor({ work, onUpdate, onClose }) {
  const genres = useResource("/genres");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [removeCover, setRemoveCover] = useState(false);
  const [file, setFile] = useState(null);
  const genreIds = work.genres.map(genre => genre.id);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const changes = {};
    for (const key of ["title", "type", "author", "year", "country", "age_rating", "description"]) {
      const text = form.get(key).trim();
      const value = key === "year" && text ? Number(text) : text || null;
      if (value !== work[key]) changes[key] = value;
    }
    if (!form.get("title").trim()) {
      setError("Введите название произведения");
      return;
    }
    if (genres.data) {
      const selected = form.getAll("genre");
      if (selected.length !== genreIds.length || selected.some(id => !genreIds.includes(id))) {
        changes.genre_ids = selected;
      }
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError("Обложка должна быть не больше 10 МиБ");
      return;
    }
    const path = `/me/private-works/${work.id}`;
    let updated = work;
    setSaving(true);
    setError("");
    try {
      if (Object.keys(changes).length) {
        const saved = await api(path, { method: "PATCH", body: JSON.stringify(changes) });
        updated = saved.work;
        onUpdate(updated);
      }
      if (file) {
        const body = new FormData();
        body.append("file", file);
        const saved = await api(path + "/cover", { method: "PUT", body });
        onUpdate({ ...updated, cover_url: saved.cover_url });
      } else if (removeCover) {
        await api(path + "/cover", { method: "DELETE" });
        onUpdate({ ...updated, cover_url: null });
      }
      onClose();
    } catch (e) {
      setError(updated === work ? e.message : `Данные карточки сохранены. Не удалось изменить обложку. ${e.message}`);
    } finally {
      setSaving(false);
    }
  }

  return <form onSubmit={save} aria-label="Редактирование личного произведения">
    <fieldset className="form-grid private-editor" disabled={saving}>
      <label>Название<input name="title" defaultValue={work.title} required maxLength={300} /></label>
      <label>Тип<select name="type" defaultValue={work.type}>
        {Object.entries(TYPE_LABELS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Автор / создатели<input name="author" defaultValue={work.author} maxLength={1000} /></label>
      <label>Год<input name="year" type="number" defaultValue={work.year} min="1" max="9999" /></label>
      <label>Страна<input name="country" defaultValue={work.country} maxLength={100} /></label>
      <label>Возрастное ограничение<select name="age_rating" defaultValue={work.age_rating || ""}>
        <option value="">Не указано</option>
        {["0+", "6+", "12+", "16+", "18+"].map(age => <option key={age}>{age}</option>)}
      </select></label>
      <label>Описание<textarea name="description" rows="3" defaultValue={work.description} maxLength={10000} /></label>
      <details><summary>Жанры</summary>
        {genres.loading && <p role="status">Загрузка жанров…</p>}
        {genres.error && <p role="alert">{genres.error}</p>}
        <div className="private-genres">{genres.data?.items.map(genre =>
          <label key={genre.id}><input type="checkbox" name="genre" value={genre.id}
            defaultChecked={genreIds.includes(genre.id)} /> {genre.name}</label>
        )}</div>
      </details>
      <label>Обложка<input type="file" accept="image/jpeg,image/png,image/webp" disabled={removeCover}
        onChange={event => setFile(event.target.files[0] || null)} /></label>
      {work.cover_url && <label><input type="checkbox" checked={removeCover} disabled={Boolean(file)}
        onChange={event => setRemoveCover(event.target.checked)} /> Удалить обложку</label>}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button className="btn" type="submit">{saving ? "Сохранение…" : "Сохранить карточку"}</button>
        <button className="btn ghost" type="button" onClick={onClose}>Отмена</button>
      </div>
    </fieldset>
  </form>;
}
