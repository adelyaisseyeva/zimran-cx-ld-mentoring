import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";

const CRITERIA: { key: string; label: string }[] = [
  { key: "tech_proficiency", label: "Tech Proficiency" },
  { key: "tone_cascades", label: "Tone & Cascades" },
  { key: "attention", label: "Attention" },
  { key: "learning_curve", label: "Learning Curve" },
  { key: "productivity_pace", label: "Productivity & Pace" },
  { key: "discipline_engagement", label: "Discipline & Engagement" },
];

export function MenteeDetailPage() {
  const { menteeId } = useParams<{ menteeId: string }>();
  const navigate = useNavigate();
  const [mentee, setMentee] = useState<Mentee | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [scorecards, setScorecards] = useState<Record<number, Scorecard | undefined>>({});

  useEffect(() => {
    (async () => {
      const m = await api<Mentee>(`/mentees/${menteeId}`);
      setMentee(m);
      const s = await api<{ items: Shift[] }>(`/shifts?mentee_id=${menteeId}`);
      setShifts(s.items);
      const sc: Record<number, Scorecard | undefined> = {};
      for (const sh of s.items) {
        try {
          sc[sh.id] = await api<Scorecard>(`/scorecards/by-shift/${sh.id}`);
        } catch {
          sc[sh.id] = undefined;
        }
      }
      setScorecards(sc);
    })();
  }, [menteeId]);

  if (!mentee) return <div>Loading…</div>;

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => {
            // Prefer back if there's history; otherwise fall back to /mentees.
            if (window.history.length > 1) navigate(-1);
            else navigate("/mentees");
          }}
          className="inline-flex items-center gap-1 rounded border px-3 py-1 text-sm hover:bg-slate-50"
        >
          ← Back to Mentees
        </button>
      </div>
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {mentee.avatar_url && (
            <img
              src={mentee.avatar_url}
              alt={mentee.full_name}
              className="h-16 w-16 rounded-full"
            />
          )}
          <div>
            <h1 className="text-2xl font-bold">{mentee.full_name}</h1>
            <div className="text-slate-600">
              {mentee.property.name} · started {mentee.mentoring_start_date}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            to="/mentees"
            className="rounded border px-3 py-2 hover:bg-slate-50"
          >
            All mentees
          </Link>
          <button
            onClick={() => window.print()}
            className="rounded border px-3 py-2 hover:bg-slate-50"
          >
            Print report
          </button>
        </div>
      </header>

      <div className="space-y-6">
        {[1, 2, 3].map((day) => {
          const shift = shifts.find((s) => s.day_number === day);
          const sc = shift ? scorecards[shift.id] : undefined;
          const byKey = new Map(
            (sc?.criteria ?? []).map((c) => [c.criterion_key, c])
          );
          return (
            <section key={day} className="border-t pt-4">
              <h2 className="mb-2 text-lg font-semibold">
                Day {day}
                {shift ? (
                  <span className="ml-2 text-sm text-slate-500">
                    {shift.shift_date} · status: {sc?.status ?? "not started"}
                  </span>
                ) : (
                  <span className="ml-2 text-sm text-slate-500">
                    no shift assigned
                  </span>
                )}
              </h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-600">
                    <th className="py-1 w-1/3">Criterion</th>
                    <th className="py-1 w-16">Score</th>
                    <th className="py-1">Comment</th>
                  </tr>
                </thead>
                <tbody>
                  {CRITERIA.map(({ key, label }) => {
                    const c = byKey.get(key);
                    return (
                      <tr key={key} className="border-t align-top">
                        <td className="py-2 font-medium">{label}</td>
                        <td className="py-2">{c?.score ?? "—"}</td>
                        <td className="py-2 whitespace-pre-wrap">
                          {c?.comment || (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="mt-3">
                <div className="font-medium">Strengths</div>
                <p className="whitespace-pre-wrap text-slate-700">
                  {sc?.strengths || (
                    <span className="text-slate-400">—</span>
                  )}
                </p>
              </div>
              <div className="mt-2">
                <div className="font-medium">Areas for improvement</div>
                <p className="whitespace-pre-wrap text-slate-700">
                  {sc?.areas_for_improvement || (
                    <span className="text-slate-400">—</span>
                  )}
                </p>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
