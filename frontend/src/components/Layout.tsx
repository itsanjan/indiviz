import { NavLink, Outlet } from "react-router-dom";
import { useBackendStatus } from "../hooks/useBackendStatus";
import { useAdminStore } from "../store/adminStore";
import "./Layout.css";

const links = [
  { to: "/", label: "Dashboards", end: true },
  { to: "/process-views", label: "Process Views" },
  { to: "/3d-view", label: "3D View" },
  { to: "/assets", label: "Assets & Tags" },
];

const adminLinks = [
  { to: "/admin/system", label: "System Monitor" },
  { to: "/admin/communication", label: "Communication" },
];

const RUN_MODE = import.meta.env.MODE === "production" ? "production" : "local dev";

export default function Layout() {
  const { connected, checked } = useBackendStatus();
  const { adminMode, toggleAdminMode } = useAdminStore();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand">
            <span className="brand-mark" />
            Indiviz
          </div>
          <div className="tagline">See your plant, live.</div>
        </div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "active" : "")}>
              {l.label}
            </NavLink>
          ))}
          {adminMode && (
            <>
              <div className="nav-divider">Admin</div>
              {adminLinks.map((l) => (
                <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? "active" : "")}>
                  {l.label}
                </NavLink>
              ))}
            </>
          )}
        </nav>
        <div className="sidebar-footer">
          <label className="admin-toggle">
            <input type="checkbox" checked={adminMode} onChange={toggleAdminMode} />
            Admin mode
          </label>
          <div className="status-row">
            <span className={`status-dot ${checked ? (connected ? "connected" : "disconnected") : "pending"}`} />
            {checked ? (connected ? "Backend connected" : "Backend unreachable") : "Checking backend…"}
          </div>
          <div className="version-row">Indiviz v2.0 &middot; {RUN_MODE}</div>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
