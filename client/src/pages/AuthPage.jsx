import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeId, setCodeId] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const { checkAuth } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      if (!codeId) {
        const address = email.trim();
        const result = await api("/auth/request-code", {
          method: "POST",
          body: JSON.stringify({ email: address }),
        });
        setEmail(address);
        setCodeId(result.code_id);
        return;
      }
      await api("/auth/verify-code", {
        method: "POST",
        body: JSON.stringify({ code_id: codeId, code }),
      });
      await checkAuth();
      navigate(pathname.startsWith("/shared/collections/") ? pathname + search : "/catalog", { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  function returnToEmail() {
    setError("");
    setCode("");
    setCodeId("");
  }

  return (
    <main className="auth-page">
      <div className="auth-mascot" aria-hidden="true">
        <img src="/mascots/sign-in.webp" width="791" height="940" alt="" />
      </div>
      <section className="auth-box" aria-labelledby="auth-title">
        <p className="auth-brand">Shiba Diary</p>
        <h1 id="auth-title">{codeId ? "Код из письма" : "Вход в аккаунт"}</h1>
        <p className="auth-help">
          {codeId ? <>Почтовый сервис принял письмо для <strong>{email}</strong>.</> : "Укажите почту. При первом входе аккаунт создастся автоматически."}
        </p>
        <form className="auth-form" onSubmit={submit}>
          {codeId ? (
            <label htmlFor="auth-code">Код из 6 цифр
              <input key="code" id="auth-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                placeholder="000000" required autoFocus value={code}
                onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ""))} />
            </label>
          ) : (
            <label htmlFor="auth-email">Электронная почта
              <input key="email" id="auth-email" type="email" autoComplete="email" placeholder="name@example.com"
                required value={email} onChange={event => setEmail(event.target.value)} />
            </label>
          )}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="btn" disabled={pending || (codeId && code.length !== 6)}>
            {codeId ? "Войти" : "Получить код"}
          </button>
          {codeId && (
            <>
              <p className="auth-delivery-help">Если письма нет, проверьте папку «Спам».</p>
              <button className="auth-back" type="button" disabled={pending} onClick={returnToEmail}>
                Проверить адрес или запросить код снова
              </button>
            </>
          )}
        </form>
      </section>
    </main>
  );
}
