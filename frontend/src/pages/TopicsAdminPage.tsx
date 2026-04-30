import { useEffect, useState } from "react";
import { api } from "../api";

type Topic = {
  id: number;
  day_number: number;
  label: string;
  display_order: number;
  is_active: boolean;
};

export function TopicsAdminPage() {
  const [day, setDay] = useState<1 | 2 | 3>(1);
  const [items, setItems] = useState<Topic[]>([]);
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const r = await api<{ items: Topic[] }>(`/topics?day_number=${day}`);
    setItems(r.items);
  };

  useEffect(() => {
    load();
  }, [day]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!label.trim()) return;
    const order = items.length + 1;
    try {
      await api("/topics", {
        method: "POST",
        body: JSON.stringify({ day_number: day, label, display_order: order }),
      });
      setLabel("");
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setError(`Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`);
    }
  };

  const update = async (t: Topic, patch: Partial<Topic>) => {
    setError(null);
    try {
      await api(`/topics/${t.id}`, { method: "PATCH", body: JSON.stringify(patch) });
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setError(`Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`);
    }
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">Topics</h1>
      <div className="mb-4 flex gap-2">
        {[1, 2, 3].map((d) => (
          <button
            key={d}
            onClick={() => setDay(d as 1 | 2 | 3)}
            className={`rounded border px-3 py-1 ${day === d ? "bg-blue-600 text-white" : ""}`}
          >
            Day {d}
          </button>
        ))}
      </div>
      <form onSubmit={create} className="mb-4 flex gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={`New Day ${day} topic`}
          className="flex-1 rounded border px-3 py-2"
        />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Add</button>
      </form>
      {error && (
        <div className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{error}</div>
      )}
      <ul className="space-y-2">
        {items.map((t) => (
          <li key={t.id} className="flex items-center gap-2 border-b py-2">
            <span className="w-8 text-slate-500">#{t.display_order}</span>
            <input
              defaultValue={t.label}
              onBlur={(e) => {
                if (e.target.value !== t.label) update(t, { label: e.target.value });
              }}
              className="flex-1 rounded border px-2 py-1"
            />
            <button
              onClick={() => update(t, { is_active: !t.is_active })}
              className="text-sm text-blue-600 hover:underline"
            >
              {t.is_active ? "Deactivate" : "Activate"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
