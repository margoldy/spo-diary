import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, workPath } from "../api/client";
import useResource from "../api/useResource";
import PageControls from "../components/PageControls";
import WorkCard from "../components/WorkCard";

function SharedCollection({ token }) {
  const [offset, setOffset] = useState(0);
  const [saving, setSaving] = useState(null);
  const [added, setAdded] = useState({});
  const [failure, setFailure] = useState("");
  const { data, error, loading } = useResource(`/shared/collections/${token}?offset=${offset}`);
  const navigate = useNavigate();

  async function add(work) {
    setSaving(work.id);
    setFailure("");
    try {
      await api("/me/library", { method: "POST", body: JSON.stringify({ work_id: work.id }) });
      setAdded(previous => ({ ...previous, [work.id]: true }));
    } catch (error) {
      setFailure(error.message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="diary-page">
      <Link to="/library/collections">← Личные подборки</Link>
      {loading && <p role="status">Загрузка…</p>}
      {(error || failure) && <p role="alert">{error || failure}</p>}
      {data && <>
        <h1>{data.name}</h1>
        {data.total === 0 && <p>В подборке нет произведений из общего каталога.</p>}
        <div className="grid">
          {data.items.map(work => {
            const inLibrary = work.library || added[work.id];
            return <WorkCard key={work.id} work={work} onOpen={() => navigate(workPath(work))}
              badgeText={inLibrary ? "В библиотеке" : null}
              actionHtml={!inLibrary && <button className="btn small" disabled={saving !== null} onClick={() => add(work)}>
                В библиотеку
              </button>} />;
          })}
        </div>
        <PageControls offset={offset} total={data.total} onChange={setOffset} />
      </>}
    </section>
  );
}

export default function SharedCollectionPage() {
  const { token } = useParams();
  return <SharedCollection key={token} token={token} />;
}
