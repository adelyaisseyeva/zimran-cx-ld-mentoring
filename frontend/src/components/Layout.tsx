import { Outlet } from "react-router-dom";
import { NotificationsBell } from "./NotificationsBell";
import { Sidebar } from "./Sidebar";

export function Layout() {
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 overflow-auto p-6">
        <div className="mb-4 flex justify-end">
          <NotificationsBell />
        </div>
        <Outlet />
      </main>
    </div>
  );
}
