import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useTheme } from "../theme/ThemeContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded px-3 py-2 ${
    isActive
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
      : "hover:bg-slate-100"
  }`;

export function Sidebar() {
  const { user, logout } = useAuth();
  const { dark, toggleDark, toggleSidebar } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  if (!user) return null;
  return (
    <aside className="flex h-screen w-56 flex-col border-r bg-white p-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="text-lg font-bold">Mentoring File</div>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Hide sidebar"
          title="Hide sidebar"
          className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
        >
          ◂
        </button>
      </div>
      <nav className="flex flex-col gap-1">
        <NavLink to="/mentees" className={linkClass}>Mentees</NavLink>
        {user.role === "mentor" && (
          <NavLink to="/my-shifts" className={linkClass}>My shifts</NavLink>
        )}
        {user.role === "admin" && (
          <>
            <NavLink to="/admin/users" className={linkClass}>Users</NavLink>
            <NavLink to="/admin/mentees" className={linkClass}>Manage mentees</NavLink>
          </>
        )}
      </nav>

      <div className="relative mt-auto" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded border px-3 py-2 hover:bg-slate-50"
        >
          <span className="text-left">
            <span className="block text-sm font-medium">{user.full_name}</span>
            <span className="block text-xs capitalize text-slate-500">
              {user.role}
            </span>
          </span>
          <span className="text-slate-400">{menuOpen ? "▾" : "▸"}</span>
        </button>
        {menuOpen && (
          <div className="absolute bottom-12 left-0 z-10 w-full rounded-lg border bg-white p-1 shadow-lg">
            <button
              type="button"
              onClick={toggleDark}
              className="flex w-full items-center justify-between rounded px-3 py-2 text-sm hover:bg-slate-100"
            >
              <span>Dark mode</span>
              <span
                className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 ${
                  dark ? "bg-blue-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`h-4 w-4 transform rounded-full bg-white transition ${
                    dark ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="block w-full rounded px-3 py-2 text-left text-sm text-red-600 hover:bg-slate-100"
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
