import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const initial = user ? (user.name || user.email || "U")[0].toUpperCase() : "!";

  return (
    <>
      <header>
        <div className="nav">
          <NavLink to="/catalog" className={({ isActive }) => isActive ? "active" : ""}>
            <button>Каталог</button>
          </NavLink>
          <NavLink to="/library" className={({ isActive }) => isActive ? "active" : ""}>
            <button>Моя библиотека</button>
          </NavLink>
          <NavLink to="/recommendations" className={({ isActive }) => isActive ? "active" : ""}>
            <button>Рекомендации</button>
          </NavLink>
        </div>
        <div className="user-chip">
          <span>{user ? user.name || user.email : "Гость"}</span>
          <div className="avatar">{initial}</div>
          {user && (
            <button className="btn dark small" onClick={handleLogout}>Выйти</button>
          )}
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}