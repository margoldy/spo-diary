import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../../public/logo.jpg";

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
        {/* Блок логотипа */}
        <Link to="/catalog" className="brand-link">
          <div className="logo-link">
            <img src={logo} alt="Logo" className="logo-img" />
          </div>
          <span className="brand-title">SHIBA<br />DIARY</span>
        </Link>

        {/* Навигация */}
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
          {user?.role === "admin" && <NavLink className="admin-nav" to="/admin">Админка</NavLink>}
        </div>

        {/* Профиль */}
        <div className="user-chip">
          <span>{user ? user.name || user.email : "Гость"}</span>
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
