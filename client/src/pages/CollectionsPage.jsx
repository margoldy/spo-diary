import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import useResource from "../api/useResource";
import PageControls from "../components/PageControls";
import MascotEmpty from "../components/MascotEmpty";

export default function CollectionsPage() {
  const [offset, setOffset] = useState(0);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");
  const { data, error, loading } = useResource(`/me/collections?offset=${offset}`);
  const navigate = useNavigate();

  async function create(event) {
    event.preventDefault();
    setSaving(true);
    setFailure("");
    try {
      const collection = await api("/me/collections", { method: "POST", body: JSON.stringify({ name: name.trim() }) });
      navigate(`/library/collections/${collection.id}`);
    } catch (error) {
      setFailure(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel">
      <Link to="/library">← Моя библиотека</Link>
      <h1>Личные подборки</h1>
      <form className="collection-form" onSubmit={create}>
        <label>Название новой подборки
          <input required maxLength={100} value={name} onChange={event => setName(event.target.value)} />
        </label>
        <button className="btn" disabled={saving || !name.trim()}>Создать подборку</button>
      </form>
      {(error || failure) && <p role="alert">{error || failure}</p>}
      {loading && <p role="status">Загрузка…</p>}
      {data && <>
        {data.total === 0 && (
          <MascotEmpty mascot="collections">
            <p>У вас пока нет подборок.</p>
          </MascotEmpty>
        )}
        <ul className="collection-list">
          {data.items.map(collection => <li key={collection.id}>
            <Link to={`/library/collections/${collection.id}`}>{collection.name}</Link>
            <span className="muted">{collection.count}</span>
          </li>)}
        </ul>
        <PageControls offset={offset} total={data.total} onChange={setOffset} />
      </>}
    </div>
  );
}
