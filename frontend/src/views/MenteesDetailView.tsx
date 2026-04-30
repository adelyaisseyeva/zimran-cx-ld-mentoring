import { useEffect, useState } from "react";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };

const CRITERIA: { key: string; label: string }[] = [
  { key: "tech_proficiency", label: "Tech" },
  { key: "tone_cascades", label: "Tone" },
  { key: "attention", label: "Attention" },
  { key: "learning_curve", label: "Learning Curve" },
  { key: "productivity_pace", label: "Productivity & Pace" },
  { key: "discipline_engagement", label: "Discipline & Engagement" },
];

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-sm text-slate-500">{label}</div>
      <div className="rounded bg-slate-100 px-3 py-2 text-slate-900">{children}</div>
    </div>
  );
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)}/${y}`;
}

export function MenteesDetailView({ mentees }: { mentees: Mentee[] }) {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [mentors, setMentors] = useState<AdminUser[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      const s = await api<{ items: Shift[] }>("/shifts");
      const u = await api<{ items: AdminUser[] }>("/users");
      setShifts(s.items);
      setMentors(u.items);
      if (s.items.length > 0 && selectedShiftId === null) {
        setSelectedShiftId(s.items[0].id);
      }
    })();
  }, []);

  useEffect(() => {
    if (selectedShiftId === null) {
      setScorecard(null);
      return;
    }
    (async () => {
      try {
        const sc = await api<Scorecard>(`/scorecards/by-shift/${selectedShiftId}`);
        setScorecard(sc);
      } catch {
        setScorecard(null);
      }
    })();
  }, [selectedShiftId]);

  const menteeById = new Map(mentees.map((m) => [m.id, m]));
  const mentorById = new Map(mentors.map((u) => [u.id, u]));

  const rows = shifts
    .map((s) => ({
      shift: s,
      mentee: menteeById.get(s.mentee_id),
      mentor: mentorById.get(s.mentor_id),
    }))
    .filter((r) => r.mentee && r.mentor)
    .filter((r) =>
      r.mentee!.full_name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const byMentor = a.mentor!.full_name.localeCompare(b.mentor!.full_name);
      if (byMentor !== 0) return byMentor;
      const byMentee = a.mentee!.full_name.localeCompare(b.mentee!.full_name);
      if (byMentee !== 0) return byMentee;
      return a.shift.day_number - b.shift.day_number;
    });

  const selected = rows.find((r) => r.shift.id === selectedShiftId);
  const criteriaByKey = new Map(
    (scorecard?.criteria ?? []).map((c) => [c.criterion_key, c])
  );

  return (
    <div className="grid grid-cols-[280px_1fr] gap-0 overflow-hidden rounded-lg bg-white shadow">
      <aside className="border-r p-4">
        <input
          className="mb-3 w-full rounded border px-3 py-2 text-sm"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <ul className="space-y-1">
          {rows.map(({ shift, mentee, mentor }) => (
            <li key={shift.id}>
              <button
                type="button"
                onClick={() => setSelectedShiftId(shift.id)}
                className={`block w-full rounded px-3 py-2 text-left ${
                  shift.id === selectedShiftId
                    ? "bg-blue-50"
                    : "hover:bg-slate-50"
                }`}
              >
                <div className="font-medium">{mentee!.full_name}</div>
                <div className="text-xs text-slate-500">
                  {mentor!.full_name} · Day {shift.day_number}
                </div>
              </button>
            </li>
          ))}
          {rows.length === 0 && (
            <li className="px-3 py-2 text-sm text-slate-500">
              No shifts to show
            </li>
          )}
        </ul>
      </aside>

      <section className="p-8">
        {!selected ? (
          <div className="text-slate-500">Select a row to see details</div>
        ) : (
          <div className="space-y-5">
            <header>
              <h1 className="text-3xl font-bold">{selected.mentee!.full_name}</h1>
              <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
                <dt className="text-slate-500">Mentor</dt>
                <dd className="text-slate-900">{selected.mentor!.full_name}</dd>
                <dt className="text-slate-500">Day</dt>
                <dd className="text-slate-900">{selected.shift.day_number}</dd>
                <dt className="text-slate-500">Date</dt>
                <dd className="text-slate-900">
                  {formatDate(selected.shift.shift_date)}
                </dd>
                <dt className="text-slate-500">Product</dt>
                <dd className="text-slate-900">{selected.mentee!.property.name}</dd>
                <dt className="text-slate-500">Status</dt>
                <dd className="text-slate-900">{scorecard?.status ?? "not started"}</dd>
              </dl>
            </header>

            <div className="border-t pt-5">
              {CRITERIA.map(({ key, label }) => {
                const c = criteriaByKey.get(key);
                return (
                  <div key={key} className="mb-4 space-y-3">
                    <FieldRow label={`${label} Score`}>
                      {c?.score != null ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-sm font-medium text-blue-700">
                          {c.score}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </FieldRow>
                    <FieldRow label={`${label} Note`}>
                      {c?.comment || <span className="text-slate-400">—</span>}
                    </FieldRow>
                  </div>
                );
              })}

              <FieldRow label="Strengths">
                {scorecard?.strengths || (
                  <span className="text-slate-400">—</span>
                )}
              </FieldRow>
              <div className="mt-3">
                <FieldRow label="Areas for improvement">
                  {scorecard?.areas_for_improvement || (
                    <span className="text-slate-400">—</span>
                  )}
                </FieldRow>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
