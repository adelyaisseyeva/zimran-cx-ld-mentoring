import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import type { Mentee, Property, Shift } from "../types";

function groupByWave(list: Mentee[]): Array<[number | null, Mentee[]]> {
  const map = new Map<number | null, Mentee[]>();
  for (const m of list) {
    const w = m.wave ?? null;
    if (!map.has(w)) map.set(w, []);
    map.get(w)!.push(m);
  }
  return Array.from(map.entries()).sort(([a], [b]) => {
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return a - b;
  });
}

function waveLabel(wave: number | null): string {
  return wave != null ? `Wave ${wave}` : "Without wave";
}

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
    wave: "" as string | number,
    property_id: 0,
  });
  const [shiftForm, setShiftForm] = useState<{
    mentee_ids: number[];
    day_number: number;
    shift_date: string;
    mentor_id: number;
  }>({
    mentee_ids: [],
    day_number: 1,
    shift_date: "",
    mentor_id: 0,
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: "",
    mentoring_start_date: "",
    wave: "" as string | number,
    property_id: 0,
  });
  const [editingShiftId, setEditingShiftId] = useState<number | null>(null);
  const [shiftEditForm, setShiftEditForm] = useState<{
    shift_date: string;
    mentor_id: number;
  }>({ shift_date: "", mentor_id: 0 });
  const [addMenteeOpen, setAddMenteeOpen] = useState(false);
  const [assignShiftOpen, setAssignShiftOpen] = useState(false);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [archivedMentees, setArchivedMentees] = useState<Mentee[]>([]);

  const load = async () => {
    const m = await api<{ items: Mentee[] }>("/mentees");
    const archived = await api<{ items: Mentee[] }>("/mentees?archived=true");
    const s = await api<{ items: Shift[] }>("/shifts");
    const p = await api<{ items: Property[] }>("/properties");
    const u = await api<{ items: AdminUser[] }>("/users");
    setMentees(m.items);
    setArchivedMentees(archived.items);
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
    if (form.wave === "" || Number(form.wave) <= 0) {
      setMenteeError("Pick a wave number");
      return;
    }
    const payload = {
      full_name: form.full_name,
      mentoring_start_date: form.mentoring_start_date,
      wave: Number(form.wave),
      property_id: form.property_id,
    };
    try {
      await api("/mentees", { method: "POST", body: JSON.stringify(payload) });
      setForm({ full_name: "", mentoring_start_date: "", wave: "", property_id: 0 });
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
    if (shiftForm.mentee_ids.length === 0 || !shiftForm.mentor_id) {
      setShiftError("Pick at least one mentee and a mentor");
      return;
    }
    const failures: string[] = [];
    for (const menteeId of shiftForm.mentee_ids) {
      try {
        await api("/shifts", {
          method: "POST",
          body: JSON.stringify({
            mentee_id: menteeId,
            day_number: shiftForm.day_number,
            shift_date: shiftForm.shift_date,
            mentor_id: shiftForm.mentor_id,
          }),
        });
      } catch (err) {
        const e = err as { status: number; details?: { detail?: unknown } };
        const mentee = mentees.find((m) => m.id === menteeId);
        const reason =
          e.status === 409
            ? "already has a shift for that day"
            : JSON.stringify(e.details?.detail ?? e);
        failures.push(`${mentee?.full_name ?? `#${menteeId}`}: ${reason}`);
      }
    }
    await load();
    if (failures.length > 0) {
      setShiftError(`Some shifts failed: ${failures.join("; ")}`);
    } else {
      setShiftForm({ mentee_ids: [], day_number: 1, shift_date: "", mentor_id: 0 });
    }
  };

  const toggleMentee = (id: number) => {
    setShiftForm((f) =>
      f.mentee_ids.includes(id)
        ? { ...f, mentee_ids: f.mentee_ids.filter((x) => x !== id) }
        : { ...f, mentee_ids: [...f.mentee_ids, id] }
    );
  };

  const startEdit = (m: Mentee) => {
    setEditingId(m.id);
    setEditForm({
      full_name: m.full_name,
      mentoring_start_date: m.mentoring_start_date,
      wave: m.wave ?? "",
      property_id: m.property.id,
    });
    setMenteeError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setMenteeError(null);
  };

  const saveEdit = async () => {
    if (editingId === null) return;
    setMenteeError(null);
    const payload: Record<string, unknown> = {
      full_name: editForm.full_name,
      mentoring_start_date: editForm.mentoring_start_date,
      property_id: editForm.property_id,
    };
    if (editForm.wave !== "") payload.wave = Number(editForm.wave);
    try {
      await api(`/mentees/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setEditingId(null);
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setMenteeError(
        `Failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`
      );
    }
  };

  const startEditShift = (s: Shift) => {
    setEditingShiftId(s.id);
    setShiftEditForm({ shift_date: s.shift_date, mentor_id: s.mentor_id });
    setShiftError(null);
  };

  const cancelEditShift = () => {
    setEditingShiftId(null);
    setShiftError(null);
  };

  const saveEditShift = async () => {
    if (editingShiftId === null) return;
    setShiftError(null);
    try {
      await api(`/shifts/${editingShiftId}`, {
        method: "PATCH",
        body: JSON.stringify({
          shift_date: shiftEditForm.shift_date,
          mentor_id: shiftEditForm.mentor_id,
        }),
      });
      setEditingShiftId(null);
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setShiftError(
        `Update failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`
      );
    }
  };

  const deleteMentee = async (m: Mentee) => {
    if (!window.confirm(`Delete ${m.full_name}? This also hides their shifts.`)) {
      return;
    }
    setMenteeError(null);
    try {
      await api(`/mentees/${m.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      const e = err as { status: number; details?: { detail?: unknown } };
      setMenteeError(
        `Delete failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`
      );
    }
  };

  const archiveWave = async (wave: number | null, list: Mentee[]) => {
    const label = waveLabel(wave);
    if (
      !window.confirm(
        `Archive ${label}? This will archive ${list.length} mentee${
          list.length === 1 ? "" : "s"
        }. Their shifts and scorecards are preserved but they'll be hidden from the active workspace.`
      )
    ) {
      return;
    }
    setMenteeError(null);
    const failures: string[] = [];
    await Promise.all(
      list.map(async (m) => {
        try {
          await api(`/mentees/${m.id}/archive`, { method: "POST" });
        } catch (err) {
          const e = err as { status: number; details?: { detail?: unknown } };
          failures.push(
            `${m.full_name}: ${JSON.stringify(e.details?.detail ?? e)}`
          );
        }
      })
    );
    await load();
    if (failures.length > 0) {
      setMenteeError(`Archive failed for some: ${failures.join("; ")}`);
    }
  };

  const unarchiveWave = async (_wave: number | null, list: Mentee[]) => {
    setMenteeError(null);
    const failures: string[] = [];
    await Promise.all(
      list.map(async (m) => {
        try {
          await api(`/mentees/${m.id}/unarchive`, { method: "POST" });
        } catch (err) {
          const e = err as { status: number; details?: { detail?: unknown } };
          failures.push(
            `${m.full_name}: ${JSON.stringify(e.details?.detail ?? e)}`
          );
        }
      })
    );
    await load();
    if (failures.length > 0) {
      setMenteeError(`Unarchive failed for some: ${failures.join("; ")}`);
    }
  };

  const activeWaves = useMemo(() => groupByWave(mentees), [mentees]);
  const archivedWaves = useMemo(
    () => groupByWave(archivedMentees),
    [archivedMentees]
  );

  const groupedShifts = useMemo(() => {
    const byMentor = new Map<number, Map<string, Shift[]>>();
    for (const s of shifts) {
      if (!byMentor.has(s.mentor_id)) byMentor.set(s.mentor_id, new Map());
      const byDate = byMentor.get(s.mentor_id)!;
      if (!byDate.has(s.shift_date)) byDate.set(s.shift_date, []);
      byDate.get(s.shift_date)!.push(s);
    }
    const mentorIdsSorted = Array.from(byMentor.keys()).sort((a, b) => {
      const an = mentors.find((u) => u.id === a)?.full_name ?? `#${a}`;
      const bn = mentors.find((u) => u.id === b)?.full_name ?? `#${b}`;
      return an.localeCompare(bn);
    });
    return mentorIdsSorted.map((mentor_id) => {
      const byDate = byMentor.get(mentor_id)!;
      const dates = Array.from(byDate.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, list]) => ({
          date,
          items: list.slice().sort((a, b) => a.day_number - b.day_number),
        }));
      return { mentor_id, dates };
    });
  }, [shifts, mentors]);

  return (
    <div className="space-y-6">
      <section className="rounded-lg bg-white shadow">
        <button
          type="button"
          onClick={() => setAddMenteeOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg p-6 text-left hover:bg-slate-50"
        >
          <h2 className="text-xl font-bold">Add mentee</h2>
          <span className="text-slate-400">{addMenteeOpen ? "▾" : "▸"}</span>
        </button>
        {addMenteeOpen && (
        <div className="px-6 pb-6">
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
          <input
            type="number"
            min={1}
            required
            placeholder="Wave #"
            value={form.wave}
            onChange={(e) => setForm({ ...form, wave: e.target.value })}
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
        </div>
        )}

        {mentees.length > 0 && (
          <div className="border-t px-6 py-3 text-sm">
            {activeWaves.map(([wave, list]) => (
              <div
                key={wave ?? "none"}
                className="mb-4 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <div className="flex items-center justify-between rounded-t-lg bg-slate-50 px-4 py-2 dark:bg-slate-900">
                  <h3 className="font-semibold">
                    {waveLabel(wave)}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      ({list.length} mentee{list.length === 1 ? "" : "s"})
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => archiveWave(wave, list)}
                    className="rounded border border-amber-300 px-3 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/30"
                  >
                    Archive
                  </button>
                </div>
                <ul className="divide-y">
                  {list.map((m) => (
                    <li key={m.id} className="px-4 py-2">
                      {editingId === m.id ? (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            placeholder="Full name"
                            value={editForm.full_name}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                full_name: e.target.value,
                              })
                            }
                            className="rounded border px-3 py-2"
                          />
                          <input
                            type="date"
                            value={editForm.mentoring_start_date}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                mentoring_start_date: e.target.value,
                              })
                            }
                            className="rounded border px-3 py-2"
                          />
                          <input
                            type="number"
                            min={1}
                            placeholder="Wave #"
                            value={editForm.wave}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                wave: e.target.value,
                              })
                            }
                            className="rounded border px-3 py-2"
                          />
                          <select
                            value={editForm.property_id}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                property_id: Number(e.target.value),
                              })
                            }
                            className="rounded border px-3 py-2"
                          >
                            <option value="">Product…</option>
                            {properties.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                          <div className="col-span-2 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={cancelEdit}
                              className="rounded border px-3 py-1 text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="rounded bg-blue-600 px-3 py-1 text-white"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <span>
                            <span className="font-medium">{m.full_name}</span>
                            <span className="ml-2 text-slate-500">
                              {m.property.name} · started{" "}
                              {m.mentoring_start_date}
                            </span>
                          </span>
                          <span className="flex gap-3">
                            <button
                              type="button"
                              onClick={() => startEdit(m)}
                              className="text-blue-600 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMentee(m)}
                              className="text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </span>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-lg bg-white shadow">
        <button
          type="button"
          onClick={() => setAssignShiftOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg p-6 text-left hover:bg-slate-50"
        >
          <h2 className="text-xl font-bold">Assign shift</h2>
          <span className="text-slate-400">{assignShiftOpen ? "▾" : "▸"}</span>
        </button>
        {assignShiftOpen && (
        <div className="px-6 pb-6">
        <p className="mb-3 text-sm text-slate-600">
          Pick one or more mentees to assign to the same day, date, and mentor.
        </p>
        <form onSubmit={createShift} className="space-y-3">
          <div>
            <div className="mb-1 text-sm font-medium">Mentees</div>
            {mentees.length === 0 && (
              <div className="text-sm text-slate-500">
                No mentees yet — add one above.
              </div>
            )}
            <div className="grid grid-cols-2 gap-1 rounded border p-3 sm:grid-cols-3">
              {mentees.map((m) => (
                <label
                  key={m.id}
                  className="flex items-center gap-2 rounded px-2 py-1 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={shiftForm.mentee_ids.includes(m.id)}
                    onChange={() => toggleMentee(m.id)}
                  />
                  <span className="text-sm">{m.full_name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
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
          </div>
          {shiftError && (
            <div className="rounded bg-red-50 p-2 text-sm text-red-700">
              {shiftError}
            </div>
          )}
          <button className="w-full rounded bg-blue-600 px-4 py-2 text-white">
            Create {shiftForm.mentee_ids.length || ""} shift
            {shiftForm.mentee_ids.length === 1 ? "" : "s"}
          </button>
        </form>

        {shifts.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
              Existing shifts
            </h3>
            <div className="space-y-3 text-sm">
              {groupedShifts.map(({ mentor_id, dates }) => {
                const mentor = mentors.find((u) => u.id === mentor_id);
                const totalCount = dates.reduce(
                  (sum, d) => sum + d.items.length,
                  0
                );
                return (
                  <div
                    key={mentor_id}
                    className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <div className="flex items-center justify-between bg-slate-50 px-4 py-2 dark:bg-slate-900">
                      <div>
                        <span className="font-semibold">
                          {mentor?.full_name ?? `#${mentor_id}`}
                        </span>
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          ({totalCount} shift{totalCount === 1 ? "" : "s"})
                        </span>
                      </div>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-700">
                      {dates.map(({ date, items }) => (
                        <div key={date}>
                          <div className="bg-slate-50/60 px-4 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900/40 dark:text-slate-400">
                            {date}
                            <span className="ml-1 font-normal normal-case text-slate-400">
                              ({items.length})
                            </span>
                          </div>
                          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                            {items.map((s) => {
                              const mentee = mentees.find(
                                (m) => m.id === s.mentee_id
                              );
                              const isEditing = editingShiftId === s.id;
                              return (
                                <li
                                  key={s.id}
                                  className="flex flex-wrap items-center gap-3 px-4 py-2"
                                >
                                  <span className="inline-flex h-6 w-12 shrink-0 items-center justify-center rounded bg-blue-100 text-xs font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-200">
                                    Day {s.day_number}
                                  </span>
                                  <span className="min-w-[8rem] flex-1 font-medium">
                                    {mentee?.full_name ?? `#${s.mentee_id}`}
                                  </span>
                                  {isEditing && (
                                    <span className="flex flex-wrap items-center gap-2">
                                      <input
                                        type="date"
                                        value={shiftEditForm.shift_date}
                                        onChange={(e) =>
                                          setShiftEditForm({
                                            ...shiftEditForm,
                                            shift_date: e.target.value,
                                          })
                                        }
                                        className="rounded border px-2 py-0.5"
                                      />
                                      <select
                                        value={shiftEditForm.mentor_id}
                                        onChange={(e) =>
                                          setShiftEditForm({
                                            ...shiftEditForm,
                                            mentor_id: Number(e.target.value),
                                          })
                                        }
                                        className="rounded border px-2 py-0.5"
                                      >
                                        <option value="">Mentor…</option>
                                        {mentors.map((u) => (
                                          <option key={u.id} value={u.id}>
                                            {u.full_name}
                                          </option>
                                        ))}
                                      </select>
                                    </span>
                                  )}
                                  <span className="ml-auto flex gap-3">
                                    {isEditing ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={cancelEditShift}
                                          className="text-slate-600 hover:underline"
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          onClick={saveEditShift}
                                          className="text-blue-600 hover:underline"
                                        >
                                          Save
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => startEditShift(s)}
                                        className="text-blue-600 hover:underline"
                                      >
                                        Edit
                                      </button>
                                    )}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </div>
        )}
      </section>

      <section className="rounded-lg bg-white shadow">
        <button
          type="button"
          onClick={() => setArchivedOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg p-6 text-left hover:bg-slate-50"
        >
          <h2 className="text-xl font-bold">
            Archived mentees{" "}
            <span className="ml-1 text-sm font-normal text-slate-500">
              ({archivedMentees.length})
            </span>
          </h2>
          <span className="text-slate-400">{archivedOpen ? "▾" : "▸"}</span>
        </button>
        {archivedOpen && (
          <div className="px-6 pb-6">
            <p className="mb-3 text-sm text-slate-600">
              Archived mentees are hidden from the active workspace, but their
              shifts, scorecards, and topic responses are preserved in the database.
              Click Unarchive to restore.
            </p>
            {archivedMentees.length === 0 ? (
              <div className="text-sm text-slate-500">No archived mentees.</div>
            ) : (
              <div className="text-sm">
                {archivedWaves.map(([wave, list]) => (
                  <div
                    key={wave ?? "none"}
                    className="mb-4 rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <div className="flex items-center justify-between rounded-t-lg bg-slate-50 px-4 py-2 dark:bg-slate-900">
                      <h3 className="font-semibold">
                        {waveLabel(wave)}
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          ({list.length} mentee{list.length === 1 ? "" : "s"})
                        </span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => unarchiveWave(wave, list)}
                        className="rounded border border-blue-300 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900/30"
                      >
                        Unarchive
                      </button>
                    </div>
                    <ul className="divide-y">
                      {list.map((m) => (
                        <li key={m.id} className="px-4 py-2">
                          <span className="font-medium">{m.full_name}</span>
                          <span className="ml-2 text-slate-500">
                            {m.property.name} · started{" "}
                            {m.mentoring_start_date}
                            {m.archived_at && (
                              <> · archived {m.archived_at.slice(0, 10)}</>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
