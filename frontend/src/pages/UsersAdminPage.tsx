import { useEffect, useState } from "react";
import { api } from "../api";

type AdminUser = {
  id: number;
  email: string;
  full_name: string;
  role: "mentor" | "admin";
  is_active: boolean;
};

export function UsersAdminPage() {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    role: "mentor" as "mentor" | "admin",
  });

  const load = async () => {
    const r = await api<{ items: AdminUser[] }>("/users");
    setItems(r.items);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api("/users", { method: "POST", body: JSON.stringify(form) });
      setForm({ email: "", password: "", full_name: "", role: "mentor" });
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setError(
        e.status === 409
          ? "A user with that email already exists."
          : `Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`
      );
    }
  };

  const toggle = async (u: AdminUser) => {
    setError(null);
    try {
      await api(`/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setError(`Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`);
    }
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">Users</h1>
      <form onSubmit={create} className="mb-6 grid grid-cols-2 gap-2">
        <input
          placeholder="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded border px-3 py-2"
        />
        <input
          placeholder="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="rounded border px-3 py-2"
        />
        <input
          placeholder="Full name"
          required
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          className="rounded border px-3 py-2"
        />
        <select
          value={form.role}
          onChange={(e) =>
            setForm({ ...form, role: e.target.value as "mentor" | "admin" })
          }
          className="rounded border px-3 py-2"
        >
          <option value="mentor">Mentor</option>
          <option value="admin">Admin</option>
        </select>
        {error && (
          <div className="col-span-2 rounded bg-red-50 p-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <button className="col-span-2 rounded bg-blue-600 px-4 py-2 text-white">
          Create user
        </button>
      </form>
      <UsersTable
        title="Admins"
        users={items.filter((u) => u.role === "admin")}
        onToggle={toggle}
      />
      <div className="mt-6">
        <UsersTable
          title="Mentors"
          users={items.filter((u) => u.role === "mentor")}
          onToggle={toggle}
        />
      </div>
    </div>
  );
}

function UsersTable({
  title,
  users,
  onToggle,
}: {
  title: string;
  users: AdminUser[];
  onToggle: (u: AdminUser) => void;
}) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
        {title}{" "}
        <span className="ml-1 normal-case text-slate-400">({users.length})</span>
      </h2>
      {users.length === 0 ? (
        <div className="text-sm text-slate-500">None.</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-600">
              <th className="py-2">Email</th>
              <th className="py-2">Name</th>
              <th className="py-2">Active</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="py-2">{u.email}</td>
                <td className="py-2">{u.full_name}</td>
                <td className="py-2">{u.is_active ? "Yes" : "No"}</td>
                <td className="py-2">
                  <button
                    onClick={() => onToggle(u)}
                    className="text-blue-600 hover:underline"
                  >
                    {u.is_active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
