import { useEffect, useState } from "react";
import { api } from "../api";
import type { Mentee, Property } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };

export function MenteesAdminPage() {
  const [mentees, setMentees] = useState<Mentee[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [mentors, setMentors] = useState<AdminUser[]>([]);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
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
    const p = await api<{ items: Property[] }>("/properties");
    const u = await api<{ items: AdminUser[] }>("/users");
    setMentees(m.items);
    setProperties(p.items.filter((x) => x.is_active));
    setMentors(u.items.filter((x) => x.role === "mentor"));
  };

  useEffect(() => {
    load();
  }, []);

  const createMentee = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/mentees", { method: "POST", body: JSON.stringify(form) });
    setForm({ full_name: "", email: "", mentoring_start_date: "", property_id: 0 });
    await load();
  };

  const createShift = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/shifts", { method: "POST", body: JSON.stringify(shiftForm) });
    setShiftForm({ ...shiftForm, shift_date: "" });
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
            placeholder="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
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
            className="rounded border px-3 py-2"
          >
            <option value="">Property…</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button className="col-span-2 rounded bg-blue-600 px-4 py-2 text-white">
            Add mentee
          </button>
        </form>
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
          <button className="col-span-4 rounded bg-blue-600 px-4 py-2 text-white">
            Create shift
          </button>
        </form>
      </section>
    </div>
  );
}
