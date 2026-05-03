import { Link } from "react-router-dom";
import type { Mentee, Shift, Scorecard } from "../types";

type MenteeCardData = {
  mentee: Mentee;
  shifts: Shift[];
  scorecards: Record<number, Scorecard | undefined>;
};

const dayPillColor = (status: string | undefined) => {
  switch (status) {
    case "draft":
      return "bg-yellow-200 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-200";
    case "submitted":
      return "bg-blue-200 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200";
    case "locked":
      return "bg-green-200 text-green-900 dark:bg-green-900/40 dark:text-green-200";
    default:
      return "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200";
  }
};

function overallPercent(scorecard: Scorecard | undefined): number | null {
  if (!scorecard) return null;
  const scores = scorecard.criteria
    .map((c) => c.score)
    .filter((s): s is number => s != null);
  if (scores.length === 0) return null;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round((avg / 5) * 100);
}

function percentColor(p: number): string {
  if (p > 90) return "text-green-800 dark:text-green-300";
  if (p >= 70) return "text-amber-800 dark:text-amber-300";
  return "text-red-800 dark:text-red-300";
}


export function MenteesCardsView({ data }: { data: MenteeCardData[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map(({ mentee, shifts, scorecards }) => (
        <Link
          key={mentee.id}
          to={`/mentees/${mentee.id}`}
          className="rounded-lg bg-white p-4 shadow transition hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            {mentee.avatar_url ? (
              <img
                src={mentee.avatar_url}
                alt={mentee.full_name}
                className="h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 font-semibold">
                {mentee.full_name[0]}
              </div>
            )}
            <div>
              <div className="font-semibold">{mentee.full_name}</div>
              <div className="text-sm text-slate-600">{mentee.property.name}</div>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            {mentee.wave != null && (
              <span className="rounded bg-purple-100 px-2 py-0.5 font-medium text-purple-800 dark:bg-purple-900/40 dark:text-purple-200">
                Wave {mentee.wave}
              </span>
            )}
            <span>Started {mentee.mentoring_start_date}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[1, 2, 3].map((day) => {
              const shift = shifts.find((s) => s.day_number === day);
              const sc = shift ? scorecards[shift.id] : undefined;
              const status = shift ? sc?.status ?? "none" : "none";
              const percent = overallPercent(sc);
              return (
                <div
                  key={day}
                  className={`flex flex-col items-center rounded px-2 py-1 ${dayPillColor(status)}`}
                >
                  <span className="text-xs font-medium">Day {day}</span>
                  <span
                    className={`mt-0.5 text-sm font-semibold ${
                      percent != null ? percentColor(percent) : "text-slate-500"
                    }`}
                  >
                    {percent != null ? `${percent}%` : "—"}
                  </span>
                </div>
              );
            })}
          </div>
        </Link>
      ))}
    </div>
  );
}
