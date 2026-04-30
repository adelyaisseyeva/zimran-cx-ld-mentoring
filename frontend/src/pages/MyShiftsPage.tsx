import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { Mentee, Shift } from "../types";

type Row = { shift: Shift; mentee: Mentee };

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

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">My shifts</h1>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-600">
            <th className="py-2">Date</th>
            <th className="py-2">Day</th>
            <th className="py-2">Mentee</th>
            <th className="py-2">Property</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ shift, mentee }) => (
            <tr key={shift.id} className="border-t">
              <td className="py-2">{shift.shift_date}</td>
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
    </div>
  );
}
