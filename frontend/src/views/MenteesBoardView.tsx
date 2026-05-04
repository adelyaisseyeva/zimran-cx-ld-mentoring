import { useEffect, useState } from "react";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };

type Column = "not_started" | "in_progress" | "done";

const COLUMN_LABELS: Record<Column, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  done: "Done",
};

function classify(scorecard: Scorecard | undefined): Column {
  if (!scorecard) return "not_started";
  if (scorecard.status === "submitted" || scorecard.status === "locked") {
    return "done";
  }
  const filled = scorecard.criteria.filter((c) => c.score != null).length;
  if (filled > 0) return "in_progress";
  return "not_started";
}

function overallPercent(scorecard: Scorecard | undefined): number | null {
  if (!scorecard) return null;
  const scores = scorecard.criteria
    .map((c) => c.score)
    .filter((s): s is number => s != null);
  if (scores.length === 0) return null;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round((avg / 5) * 100);
}

function ScoreBadge({ percent }: { percent: number | null }) {
  if (percent == null) {
    return <span className="text-sm text-slate-400">—</span>;
  }
  // green > 90%, yellow 70-90%, red < 70%
  const color =
    percent > 90
      ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200"
      : percent >= 70
      ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
      : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200";
  return (
    <span
      className={`inline-flex h-7 min-w-[3rem] items-center justify-center rounded-full px-2 text-sm font-semibold ${color}`}
    >
      {percent}%
    </span>
  );
}

export function MenteesBoardView({
  mentees,
  mentorFilter = "all",
}: {
  mentees: Mentee[];
  mentorFilter?: number | "all";
}) {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [mentors, setMentors] = useState<AdminUser[]>([]);
  const [scorecards, setScorecards] = useState<Record<number, Scorecard | undefined>>({});

  useEffect(() => {
    (async () => {
      const s = await api<{ items: Shift[] }>("/shifts");
      const u = await api<{ items: AdminUser[] }>("/users");
      setShifts(s.items);
      setMentors(u.items);
      const scs: Record<number, Scorecard | undefined> = {};
      for (const sh of s.items) {
        try {
          scs[sh.id] = await api<Scorecard>(`/scorecards/by-shift/${sh.id}`);
        } catch {
          scs[sh.id] = undefined;
        }
      }
      setScorecards(scs);
    })();
  }, []);

  const menteeById = new Map(mentees.map((m) => [m.id, m]));
  const mentorById = new Map(mentors.map((u) => [u.id, u]));

  const cards = shifts
    .filter((s) => mentorFilter === "all" || s.mentor_id === mentorFilter)
    .map((s) => ({
      shift: s,
      mentee: menteeById.get(s.mentee_id),
      mentor: mentorById.get(s.mentor_id),
      scorecard: scorecards[s.id],
    }))
    .filter((c) => c.mentee && c.mentor);

  const grouped: Record<Column, typeof cards> = {
    not_started: [],
    in_progress: [],
    done: [],
  };
  for (const c of cards) {
    grouped[classify(c.scorecard)].push(c);
  }

  const columns: Column[] = ["not_started", "in_progress", "done"];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {columns.map((col) => (
        <div key={col} className="rounded-lg bg-slate-100 p-3">
          <div className="mb-3 flex items-center justify-between px-1">
            <h3 className="font-semibold text-slate-700">{COLUMN_LABELS[col]}</h3>
            <span className="text-sm text-slate-500">{grouped[col].length}</span>
          </div>
          <div className="space-y-2">
            {grouped[col].length === 0 && (
              <div className="rounded bg-white/50 p-3 text-center text-sm text-slate-400">
                Empty
              </div>
            )}
            {grouped[col].map(({ shift, mentee, mentor, scorecard }) => (
              <div
                key={shift.id}
                className="rounded-lg bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="font-semibold">{mentee!.full_name}</div>
                  {mentee!.wave != null && (
                    <span className="rounded bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-800 dark:bg-purple-900/40 dark:text-purple-200">
                      Wave {mentee!.wave}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm text-slate-600">{mentor!.full_name}</div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="text-xs uppercase tracking-wide text-slate-500">
                    Day {shift.day_number}
                  </div>
                  <ScoreBadge percent={overallPercent(scorecard)} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
