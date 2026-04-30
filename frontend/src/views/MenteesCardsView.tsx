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
      return "bg-yellow-200";
    case "submitted":
      return "bg-blue-200";
    case "locked":
      return "bg-green-200";
    default:
      return "bg-slate-200";
  }
};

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
              <span className="rounded bg-purple-100 px-2 py-0.5 font-medium text-purple-700">
                Wave {mentee.wave}
              </span>
            )}
            <span>Started {mentee.mentoring_start_date}</span>
          </div>
          <div className="mt-3 flex gap-2">
            {[1, 2, 3].map((day) => {
              const shift = shifts.find((s) => s.day_number === day);
              const status = shift ? scorecards[shift.id]?.status ?? "none" : "none";
              return (
                <span
                  key={day}
                  className={`rounded px-2 py-1 text-xs font-medium ${dayPillColor(status)}`}
                >
                  Day {day}
                </span>
              );
            })}
          </div>
        </Link>
      ))}
    </div>
  );
}
