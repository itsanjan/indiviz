import { NavLink, Outlet } from "react-router-dom";
import "./Layout.css";

const links = [
  { to: "/", label: "Dashboards", end: true },
  { to: "/process-views", label: "Process Views" },
  { to: "/assets", label: "Assets & Tags" },
];

export default function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" />
          Indiviz
        </div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "active" : "")}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">v1.0 &middot; local</div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
