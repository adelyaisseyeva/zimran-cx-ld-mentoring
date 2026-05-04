import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useTheme } from "../theme/ThemeContext";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DashboardIcon,
  ManageIcon,
  MenteesIcon,
  ShiftsIcon,
  TrainingIcon,
  UsersIcon,
} from "./icons";

type NavItem = {
  to: string;
  label: string;
  icon: React.ReactNode;
  visible: boolean;
};

export function Sidebar() {
  const { user, logout } = useAuth();
  const { dark, toggleDark, sidebarHidden, toggleSidebar } = useTheme();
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

  const collapsed = sidebarHidden;
  const items: NavItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: <DashboardIcon />, visible: true },
    { to: "/mentees", label: "Mentees", icon: <MenteesIcon />, visible: true },
    {
      to: "/training",
      label: "Training",
      icon: <TrainingIcon />,
      visible: true,
    },
    {
      to: "/my-shifts",
      label: "My shifts",
      icon: <ShiftsIcon />,
      visible: user.role === "mentor",
    },
    {
      to: "/admin/users",
      label: "Users",
      icon: <UsersIcon />,
      visible: user.role === "admin",
    },
    {
      to: "/admin/mentees",
      label: "Manage mentees",
      icon: <ManageIcon />,
      visible: user.role === "admin",
    },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded px-3 py-2 ${
      collapsed ? "justify-center" : ""
    } ${
      isActive
        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
        : "hover:bg-slate-100"
    }`;

  return (
    <aside
      className={`flex h-screen flex-col border-r bg-white p-3 transition-[width] ${
        collapsed ? "w-16 items-center" : "w-56"
      }`}
    >
      <div
        className={`mb-4 flex items-center ${
          collapsed ? "flex-col gap-2" : "justify-between"
        }`}
      >
        <div className="flex items-center gap-2">
          <img
            src="/mascot.svg"
            alt="Mentoring File mascot"
            className="h-8 w-8 shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
          {!collapsed && (
            <span className="text-lg font-bold">Mentoring File</span>
          )}
        </div>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
          title={collapsed ? "Show sidebar" : "Hide sidebar"}
          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          {collapsed ? (
            <ChevronRightIcon className="!h-3.5 !w-3.5" />
          ) : (
            <ChevronLeftIcon className="!h-3.5 !w-3.5" />
          )}
        </button>
      </div>

      <nav className="flex flex-col gap-1">
        {items
          .filter((i) => i.visible)
          .map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              className={linkClass}
              title={collapsed ? i.label : undefined}
            >
              {i.icon}
              {!collapsed && <span>{i.label}</span>}
            </NavLink>
          ))}
      </nav>

      <div className="relative mt-auto w-full" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={`flex w-full items-center rounded border px-3 py-2 hover:bg-slate-50 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
          title={collapsed ? `${user.full_name} · ${user.role}` : undefined}
        >
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700"
          >
            {user.full_name[0]?.toUpperCase() ?? "?"}
          </span>
          {!collapsed && (
            <>
              <span className="ml-2 flex-1 text-left">
                <span className="block truncate text-sm font-medium">
                  {user.full_name}
                </span>
                <span className="block text-xs capitalize text-slate-500">
                  {user.role}
                </span>
              </span>
              <span className="text-slate-400">{menuOpen ? "▾" : "▸"}</span>
            </>
          )}
        </button>
        {menuOpen && (
          <div
            className={`absolute z-10 rounded-lg border bg-white p-1 shadow-lg ${
              collapsed
                ? "bottom-0 left-12 w-48"
                : "bottom-12 left-0 w-full"
            }`}
          >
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
