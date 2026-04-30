import { useEffect, useState } from "react";
import { api } from "../api";
import type { Property } from "../types";

export function PropertiesAdminPage() {
  const [items, setItems] = useState<Property[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const r = await api<{ items: Property[] }>("/properties");
    setItems(r.items);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return;
    try {
      await api("/properties", { method: "POST", body: JSON.stringify({ name }) });
      setName("");
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setError(
        e.status === 409
          ? "A product with that name already exists."
          : `Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`
      );
    }
  };

  const toggle = async (p: Property) => {
    setError(null);
    try {
      await api(`/properties/${p.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !p.is_active }),
      });
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setError(`Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`);
    }
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">Products</h1>
      <form onSubmit={create} className="mb-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New product name"
          className="flex-1 rounded border px-3 py-2"
        />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Add</button>
      </form>
      {error && (
        <div className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</div>
      )}
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-600">
            <th className="py-2">Name</th>
            <th className="py-2">Active</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="py-2">{p.name}</td>
              <td className="py-2">{p.is_active ? "Yes" : "No"}</td>
              <td className="py-2">
                <button
                  onClick={() => toggle(p)}
                  className="text-blue-600 hover:underline"
                >
                  {p.is_active ? "Deactivate" : "Activate"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
