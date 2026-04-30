import { useState } from "react";
import { Link } from "react-router-dom";
import type { Mentee } from "../types";

export function MenteesDetailView({
  mentees,
  selectedId,
}: {
  mentees: Mentee[];
  selectedId?: number;
}) {
  const [search, setSearch] = useState("");
  const filtered = mentees.filter((m) =>
    m.full_name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="grid grid-cols-[280px_1fr] gap-4 rounded-lg bg-white shadow">
      <aside className="border-r p-4">
        <input
          className="mb-3 w-full rounded border px-3 py-2"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <ul className="space-y-1">
          {filtered.map((m) => (
            <li key={m.id}>
              <Link
                to={`/mentees/${m.id}`}
                className={`block rounded px-3 py-2 ${
                  m.id === selectedId ? "bg-blue-100" : "hover:bg-slate-100"
                }`}
              >
                <div className="font-medium">{m.full_name}</div>
                <div className="text-xs text-slate-600">{m.property.name}</div>
              </Link>
            </li>
          ))}
        </ul>
      </aside>
      <section className="p-6">
        {selectedId ? (
          <div>(Selected mentee {selectedId} — see MenteeDetailPage)</div>
        ) : (
          <div className="text-slate-500">Select a mentee to see details</div>
        )}
      </section>
    </div>
  );
}
