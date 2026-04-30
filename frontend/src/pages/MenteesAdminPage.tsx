import { useEffect, useState } from "react";
import { api } from "../api";
import type { Mentee, Property, Shift } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };

export function MenteesAdminPage() {
  const [mentees, setMentees] = useState<Mentee[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [mentors, setMentors] = useState<AdminUser[]>([]);
  const [menteeError, setMenteeError] = useState<string | null>(null);
  const [shiftError, setShiftError] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: "",
    mentoring_start_date: "",
    property_id: 0,
  });
  const [shiftForm, setShiftForm] = useState({
    mentee_id: 0,
    day_number: 1,
    shift_date: "",
    mentor_id: 0,
  });

  const load = async () => {
    const m = await api<{ items: Mentee[] }>("/mentees");
    const s = await api<{ items: Shift[] }>("/shifts");
    const p = await api<{ items: Property[] }>("/properties");
    const u = await api<{ items: AdminUser[] }>("/users");
    setMentees(m.items);
    setShifts(s.items);
    setProperties(p.items.filter((x) => x.is_active));
    setMentors(u.items.filter((x) => x.role === "mentor"));
  };

  useEffect(() => {
    load();
  }, []);

  const createMentee = async (e: React.FormEvent) => {
    e.preventDefault();
    setMenteeError(null);
    if (!form.property_id) {
      setMenteeError("Pick a product");
      return;
    }
    try {
      await api("/mentees", { method: "POST", body: JSON.stringify(form) });
      setForm({ full_name: "", mentoring_start_date: "", property_id: 0 });
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setMenteeError(
        `Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`
      );
    }
  };

  const createShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setShiftError(null);
    if (!shiftForm.mentee_id || !shiftForm.mentor_id) {
      setShiftError("Pick a mentee and a mentor");
      return;
    }
    try {
      await api("/shifts", { method: "POST", body: JSON.stringify(shiftForm) });
      setShiftForm({ mentee_id: 0, day_number: 1, shift_date: "", mentor_id: 0 });
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      const msg =
        e.status === 409
          ? "This mentee already has a shift for that day."
          : `Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`;
      setShiftError(msg);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold">Add mentee</h2>
        <form onSubmit={createMentee} className="grid grid-cols-2 gap-2">
          <input
            placeholder="Full name"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="rounded border px-3 py-2"
          />
          <input
            type="date"
            required
            value={form.mentoring_start_date}
            onChange={(e) => setForm({ ...form, mentoring_start_date: e.target.value })}
            className="rounded border px-3 py-2"
          />
          <select
            required
            value={form.property_id}
            onChange={(e) => setForm({ ...form, property_id: Number(e.target.value) })}
            className="col-span-2 rounded border px-3 py-2"
          >
            <option value="">Product…</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {menteeError && (
            <div className="col-span-2 rounded bg-red-50 p-2 text-sm text-red-700">
              {menteeError}
            </div>
          )}
          <button className="col-span-2 rounded bg-blue-600 px-4 py-2 text-white">
            Add mentee
          </button>
        </form>

        {mentees.length > 0 && (
          <ul className="mt-4 divide-y text-sm">
            {mentees.map((m) => (
              <li key={m.id} className="flex justify-between py-2">
                <span>
                  <span className="font-medium">{m.full_name}</span>
                  <span className="ml-2 text-slate-500">
                    {m.property.name} · started {m.mentoring_start_date}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold">Assign shift</h2>
        <form onSubmit={createShift} className="grid grid-cols-4 gap-2">
          <select
            required
            value={shiftForm.mentee_id}
            onChange={(e) =>
              setShiftForm({ ...shiftForm, mentee_id: Number(e.target.value) })
            }
            className="rounded border px-3 py-2"
          >
            <option value="">Mentee…</option>
            {mentees.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </select>
          <select
            value={shiftForm.day_number}
            onChange={(e) =>
              setShiftForm({ ...shiftForm, day_number: Number(e.target.value) })
            }
            className="rounded border px-3 py-2"
          >
            <option value={1}>Day 1</option>
            <option value={2}>Day 2</option>
            <option value={3}>Day 3</option>
          </select>
          <input
            type="date"
            required
            value={shiftForm.shift_date}
            onChange={(e) => setShiftForm({ ...shiftForm, shift_date: e.target.value })}
            className="rounded border px-3 py-2"
          />
          <select
            required
            value={shiftForm.mentor_id}
            onChange={(e) =>
              setShiftForm({ ...shiftForm, mentor_id: Number(e.target.value) })
            }
            className="rounded border px-3 py-2"
          >
            <option value="">Mentor…</option>
            {mentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </select>
          {shiftError && (
            <div className="col-span-4 rounded bg-red-50 p-2 text-sm text-red-700">
              {shiftError}
            </div>
          )}
          <button className="col-span-4 rounded bg-blue-600 px-4 py-2 text-white">
            Create shift
          </button>
        </form>

        {shifts.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-2 text-sm font-semibold text-slate-600">
              Existing shifts
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-1">Mentee</th>
                  <th className="py-1">Day</th>
                  <th className="py-1">Date</th>
                  <th className="py-1">Mentor</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((s) => {
                  const mentee = mentees.find((m) => m.id === s.mentee_id);
                  const mentor = mentors.find((m) => m.id === s.mentor_id);
                  return (
                    <tr key={s.id} className="border-t">
                      <td className="py-1">{mentee?.full_name ?? `#${s.mentee_id}`}</td>
                      <td className="py-1">Day {s.day_number}</td>
                      <td className="py-1">{s.shift_date}</td>
                      <td className="py-1">{mentor?.full_name ?? `#${s.mentor_id}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
