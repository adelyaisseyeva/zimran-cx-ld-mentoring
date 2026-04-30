import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded px-3 py-2 ${isActive ? "bg-blue-100 text-blue-700" : "hover:bg-slate-100"}`;

export function Sidebar() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <aside className="flex h-screen w-56 flex-col border-r bg-white p-4">
      <div className="mb-4 text-lg font-bold">Mentor Eval</div>
      <nav className="flex flex-col gap-1">
        <NavLink to="/mentees" className={linkClass}>Mentees</NavLink>
        {user.role === "mentor" && (
          <NavLink to="/my-shifts" className={linkClass}>My shifts</NavLink>
        )}
        {user.role === "admin" && (
          <>
            <NavLink to="/admin/properties" className={linkClass}>Properties</NavLink>
            <NavLink to="/admin/topics" className={linkClass}>Topics</NavLink>
            <NavLink to="/admin/users" className={linkClass}>Users</NavLink>
            <NavLink to="/admin/mentees" className={linkClass}>Manage mentees</NavLink>
          </>
        )}
      </nav>
      <div className="mt-auto">
        <div className="mb-2 text-sm text-slate-600">{user.full_name}</div>
        <button
          onClick={logout}
          className="w-full rounded border px-3 py-2 text-sm hover:bg-slate-50"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
