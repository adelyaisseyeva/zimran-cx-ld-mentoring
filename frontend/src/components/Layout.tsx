import { Outlet } from "react-router-dom";
import { useTheme } from "../theme/ThemeContext";
import { NotificationsBell } from "./NotificationsBell";
import { Sidebar } from "./Sidebar";

export function Layout() {
  const { sidebarHidden, toggleSidebar } = useTheme();
  return (
    <div className="flex">
      {!sidebarHidden && <Sidebar />}
      <main className="flex-1 overflow-auto p-6">
        <div className="mb-4 flex items-center justify-between">
          {sidebarHidden ? (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Show sidebar"
              title="Show sidebar"
              className="rounded border bg-white px-3 py-1 text-slate-600 hover:bg-slate-50"
            >
              ☰ Menu
            </button>
          ) : (
            <span />
          )}
          <NotificationsBell />
        </div>
        <Outlet />
      </main>
    </div>
  );
}
