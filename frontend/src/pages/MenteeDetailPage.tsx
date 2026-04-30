import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";

const CRITERIA_LABELS: Record<string, string> = {
  tech_proficiency: "Tech Proficiency",
  tone_cascades: "Tone & Cascades",
  attention: "Attention",
  learning_curve: "Learning Curve",
  productivity_pace: "Productivity & Pace",
  discipline_engagement: "Discipline & Engagement",
};

export function MenteeDetailPage() {
  const { menteeId } = useParams<{ menteeId: string }>();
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
        <button
          onClick={() => window.print()}
          className="rounded border px-3 py-2 hover:bg-slate-50"
        >
          Print report
        </button>
      </header>

      <div className="space-y-6">
        {[1, 2, 3].map((day) => {
          const shift = shifts.find((s) => s.day_number === day);
          const sc = shift ? scorecards[shift.id] : undefined;
          return (
            <section key={day} className="border-t pt-4">
              <h2 className="mb-2 text-lg font-semibold">
                Day {day}
                {shift && (
                  <span className="ml-2 text-sm text-slate-500">
                    {shift.shift_date} · status: {sc?.status ?? "no scorecard"}
                  </span>
                )}
              </h2>
              {sc ? (
                <div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-600">
                        <th className="py-1">Criterion</th>
                        <th className="py-1">Score</th>
                        <th className="py-1">Comment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sc.criteria.map((c) => (
                        <tr key={c.criterion_key} className="border-t">
                          <td className="py-1">{CRITERIA_LABELS[c.criterion_key]}</td>
                          <td className="py-1">{c.score ?? "—"}</td>
                          <td className="py-1">{c.comment ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-3">
                    <div className="font-medium">Strengths</div>
                    <p className="whitespace-pre-wrap">{sc.strengths || "—"}</p>
                  </div>
                  <div className="mt-2">
                    <div className="font-medium">Areas for improvement</div>
                    <p className="whitespace-pre-wrap">
                      {sc.areas_for_improvement || "—"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500">No scorecard for this day</div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
