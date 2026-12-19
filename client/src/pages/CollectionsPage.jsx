import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import useResource from "../api/useResource";
import PageControls from "../components/PageControls";
import LibraryNav from "../components/LibraryNav";

export default function CollectionsPage() {
  const [offset, setOffset] = useState(0);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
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
    <div className="diary-page">
      <div className="page-heading"><h1>Личные подборки</h1>
        <button className="btn" aria-expanded={creating} onClick={() => setCreating(!creating)}>Новая подборка</button>
      </div>
      <LibraryNav />
      {creating && <form className="collection-form" onSubmit={create}>
        <label>Название новой подборки
          <input autoFocus required maxLength={100} value={name} onChange={event => setName(event.target.value)} />
        </label>
        <button className="btn" disabled={saving || !name.trim()}>Создать подборку</button>
      </form>}
      {(error || failure) && <p role="alert">{error || failure}</p>}
      {loading && <p role="status">Загрузка…</p>}
      {data && <>
        {data.total === 0 && <p>У вас пока нет подборок.</p>}
        <ul className="collection-shelves">
          {data.items.map(collection => <li key={collection.id}>
            <Link to={`/library/collections/${collection.id}`}>
              <span className="shelf-symbol" aria-hidden="true"><i /><i /><i /></span>
              <span><strong>{collection.name}</strong><small>Произведений · {collection.count}</small></span>
              <span aria-hidden="true">→</span>
            </Link>
          </li>)}
        </ul>
        <PageControls offset={offset} total={data.total} onChange={setOffset} />
      </>}
    </div>
  );
}
