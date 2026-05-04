import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { Mentee, Shift } from "../types";

type Row = { shift: Shift; mentee: Mentee };

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function MyShiftsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const shifts = await api<{ items: Shift[] }>(
        `/shifts?mentor_id=${user.id}`
      );
      const mentees = await api<{ items: Mentee[] }>(`/mentees`);
      const byId = new Map(mentees.items.map((m) => [m.id, m]));
      setRows(
        shifts.items
          .map((s) => ({ shift: s, mentee: byId.get(s.mentee_id)! }))
          .filter((r) => r.mentee)
      );
    })();
  }, [user]);

  const groups = useMemo(() => {
    const m = new Map<string, Row[]>();
    for (const r of rows) {
      if (!m.has(r.shift.shift_date)) m.set(r.shift.shift_date, []);
      m.get(r.shift.shift_date)!.push(r);
    }
    return Array.from(m.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, items]) => ({
        date,
        items: items
          .slice()
          .sort(
            (a, b) =>
              a.shift.day_number - b.shift.day_number ||
              a.mentee.full_name.localeCompare(b.mentee.full_name)
          ),
      }));
  }, [rows]);

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">My shifts</h1>
      {groups.length === 0 ? (
        <div className="text-sm text-slate-500">No shifts yet.</div>
      ) : (
        <div className="space-y-6">
          {groups.map(({ date, items }) => (
            <section key={date}>
              <h2 className="mb-2 flex items-baseline gap-2 border-b pb-1 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                <span>{formatDate(date)}</span>
                <span className="text-xs font-normal normal-case text-slate-400">
                  ({items.length} {items.length === 1 ? "shift" : "shifts"})
                </span>
              </h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600 dark:text-slate-300">
                    <th className="py-2 w-20">Day</th>
                    <th className="py-2">Mentee</th>
                    <th className="py-2">Product</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(({ shift, mentee }) => (
                    <tr key={shift.id} className="border-t">
                      <td className="py-2">Day {shift.day_number}</td>
                      <td className="py-2">{mentee.full_name}</td>
                      <td className="py-2">{mentee.property.name}</td>
                      <td className="py-2">
                        <Link
                          to={`/shifts/${shift.id}/scorecard`}
                          className="text-blue-600 hover:underline"
                        >
                          Open scorecard
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
