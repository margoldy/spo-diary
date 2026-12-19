import { NavLink } from "react-router-dom";

export default function LibraryNav() {
  return <nav className="section-nav" aria-label="Разделы библиотеки">
    <NavLink end to="/library">Произведения</NavLink>
    <NavLink to="/library/collections">Подборки</NavLink>
    <NavLink to="/library/statistics">Статистика</NavLink>
  </nav>;
}
