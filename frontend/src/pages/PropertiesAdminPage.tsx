import { useEffect, useState } from "react";
import { api } from "../api";
import type { Property } from "../types";

export function PropertiesAdminPage() {
  const [items, setItems] = useState<Property[]>([]);
  const [name, setName] = useState("");

  const load = async () => {
    const r = await api<{ items: Property[] }>("/properties");
    setItems(r.items);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api("/properties", { method: "POST", body: JSON.stringify({ name }) });
    setName("");
    await load();
  };

  const toggle = async (p: Property) => {
    await api(`/properties/${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !p.is_active }),
    });
    await load();
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">Properties</h1>
      <form onSubmit={create} className="mb-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New property name"
          className="flex-1 rounded border px-3 py-2"
        />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Add</button>
      </form>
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
