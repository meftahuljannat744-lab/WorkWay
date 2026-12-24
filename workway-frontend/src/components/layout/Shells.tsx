import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LuBell, LuBookmark, LuBriefcase, LuChevronDown, LuClipboardList, LuFileText, LuGraduationCap, LuLayoutDashboard,
  LuLogOut, LuRoute, LuSearch, LuTarget, LuUserRound, LuUsers, LuTags, LuUserPen
} from "react-icons/lu";
import { useUnreadCount } from "../../lib/unread";
import { useAuth } from "../../context/AuthContext";
import { Avatar } from "../ui";

// ---------------- Logo ----------------
export function Logo({ admin, to = "/" }: { admin?: boolean; to?: string }) {
  return (
    <Link to={to} className="logo" aria-label="WorkWay home">
      <span className="mark"><LuBriefcase /></span>
      <span className="name">WorkWay</span>
      {admin && <span className="admin-tag">Admin</span>}
    </Link>
  );
}

// ---------------- Auth screens: brand panel + form column ----------------
export function AuthShell({ children, top, topLink }: { children: ReactNode; top: number; topLink?: ReactNode }) {
  return (
    <div className="auth">
      <aside className="brand" aria-hidden>
        <div className="brand-logo">
          <span className="mark"><LuBriefcase /></span>
          <span>WorkWay</span>
        </div>
        <h1 className="brand-head">
          <span>Find the right job.</span>
          <span>Grow the right skills.</span>
        </h1>
        <p className="brand-sub">Job matching, CV help and a learning roadmap —<br />all in one place.</p>
        <div className="brand-features">
          {[
            [LuTarget, "AI job matching", "See how well each job fits your skills"],
            [LuFileText, "CV suggestions", "Improve your CV for every job"],
            [LuRoute, "Learning roadmap", "Learn the skills you're missing"]
          ].map(([Icon, title, text]: any) => (
            <div className="brand-feature" key={title}>
              <span className="tile"><Icon /></span>
              <div><b>{title}</b><small>{text}</small></div>
            </div>
          ))}
        </div>
        <div className="brand-foot">© 2026 WorkWay</div>
      </aside>
      <main className="auth-main">
        {topLink && <div className="auth-top-link">{topLink}</div>}
        <div className="auth-form" style={{ paddingTop: top }}>{children}</div>
      </main>
    </div>
  );
}

// ---------------- App shell: sidebar + top bar ----------------
const USER_NAV: [string, any, string][] = [
  ["/dashboard", LuLayoutDashboard, "Dashboard"],
  ["/jobs", LuSearch, "Find Jobs"],
  ["/saved-jobs", LuBookmark, "Saved Jobs"],
  ["/applications", LuClipboardList, "My Applications"],
  ["/cv-assistant", LuFileText, "CV Assistant"],
  ["/learning", LuRoute, "Learning Roadmap"],
  ["/notifications", LuBell, "Notifications"]
];

const ADMIN_NAV: [string, any, string][] = [
  ["/admin", LuLayoutDashboard, "Dashboard"],
  ["/admin/users", LuUsers, "Users"],
  ["/admin/jobs", LuBriefcase, "Jobs"],
  ["/admin/categories", LuTags, "Categories"],
  ["/admin/learning", LuGraduationCap, "Learning Content"]
];

function Sidebar({ admin }: { admin: boolean }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const nav = admin ? ADMIN_NAV : USER_NAV;
  const unread = useUnreadCount(!admin);

  return (
    <aside className="sidebar">
      <Logo admin={admin} to={admin ? "/admin" : "/dashboard"} />
      <nav className="nav" aria-label="Main">
        {nav.map(([to, Icon, label]) => (
          <NavLink key={to} to={to} end={to === "/admin"} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <Icon aria-hidden />
            <span>{label}</span>
            {to === "/notifications" && unread > 0 && <b className="badge" aria-label={`${unread} unread`}>{unread > 99 ? "99+" : unread}</b>}
          </NavLink>
        ))}
        {!admin && (
          <>
            <div className="nav-sep" />
            <NavLink to="/profile" className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
              <LuUserRound aria-hidden />
              <span>My Profile</span>
            </NavLink>
          </>
        )}
      </nav>
      <div className="sidebar-foot">
        <button
          type="button"
          className="nav-item"
          onClick={async () => {
            await logout();
            navigate("/login");
          }}
        >
          <LuLogOut aria-hidden />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}

function Topbar({ title, admin }: { title: string; admin: boolean }) {
  const { user, photoUrl, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const unread = useUnreadCount(!admin);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(`${admin ? "/admin/jobs" : "/jobs"}${term ? `?q=${encodeURIComponent(term)}` : ""}`);
  };

  return (
    <header className="topbar">
      <h1 className="topbar-title">{title}</h1>
      <form className="topbar-search" role="search" onSubmit={submit}>
        <LuSearch aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={admin ? "Search users or jobs..." : "Search jobs, companies, skills..."}
          aria-label="Search"
        />
      </form>
      <div className="topbar-right">
        <button type="button" className="topbar-bell" aria-label="Notifications" onClick={() => navigate(admin ? "/admin" : "/notifications")}>
          <LuBell />
          {unread > 0 && <i className="bell-dot" aria-hidden />}
        </button>
        <span className="topbar-sep" />
        <div className="profile-menu" ref={menuRef}>
          <button type="button" className="profile-btn" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
            <Avatar name={user?.full_name || ""} src={admin ? null : photoUrl} size={36} />
            <span className="who">
              <b className="ellipsis">{user?.full_name}</b>
              {admin && <small>Admin</small>}
            </span>
            <LuChevronDown aria-hidden />
          </button>
          {open && (
            <div className="menu" role="menu">
              {!admin && (
                <>
                  <Link to="/profile" role="menuitem"><LuUserRound />My profile</Link>
                  <Link to="/setup-profile" role="menuitem"><LuUserPen />Set up profile</Link>
                </>
              )}
              <button
                type="button"
                role="menuitem"
                className="danger"
                onClick={async () => {
                  await logout();
                  navigate("/login");
                }}
              >
                <LuLogOut />Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function AppShell({ title, admin = false, children }: { title: string; admin?: boolean; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · WorkWay`;
  }, [title]);

  return (
    <div className="app">
      <Sidebar admin={admin} />
      <div className="main">
        <Topbar title={title} admin={admin} />
        <main className="content">{children}</main>
      </div>
    </div>
  );
}

// ---------------- Page header (title 22/600 + subtitle) ----------------
export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h2 className="page-title">{title}</h2>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

// ---------------- Simple top bar used by "Set Up Your Profile" ----------------
export function SimpleTopBar() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="simple-top">
      <Logo to="/dashboard" />
      <button
        type="button"
        className="link-btn muted"
        style={{ fontSize: 14 }}
        onClick={async () => {
          await logout();
          navigate("/login");
        }}
      >
        Log out
      </button>
    </header>
  );
}
