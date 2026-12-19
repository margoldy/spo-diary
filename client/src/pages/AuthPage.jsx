import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const [email, setEmail] = useState("test@example.com");
  const [code, setCode] = useState("");
  const [codeId, setCodeId] = useState("");
  const [msg, setMsg] = useState("");
  const { checkAuth } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  const requestCode = async () => {
    try {
      const res = await api("/auth/request-code", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setCodeId(res.code_id);
      setMsg("Код отправлен. Проверь почту или консоль сервера.");
    } catch (e) {
      setMsg(e.message);
    }
  };

  const verifyCode = async () => {
    try {
      await api("/auth/verify-code", {
        method: "POST",
        body: JSON.stringify({ code_id: codeId, code }),
      });
      await checkAuth();
      navigate(pathname.startsWith("/shared/collections/") ? pathname + search : "/catalog", { replace: true });
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <div className="auth-box">
      <h2 style={{ margin: 0 }}>Вход в аккаунт</h2>
      <p className="muted" style={{ margin: 0 }}>Запроси код — он придёт на почту.</p>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn" onClick={requestCode}>Запросить код</button>
      <input type="text" placeholder="6-значный код" value={code} onChange={(e) => setCode(e.target.value)} />
      <button className="btn" onClick={verifyCode}>Войти</button>
      {msg && <p className="muted">{msg}</p>}
    </div>
  );
}
