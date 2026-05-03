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

function dotFill(p: number): string {
  if (p > 90) return "rgb(22 163 74)"; // green-600
  if (p >= 70) return "rgb(217 119 6)"; // amber-600
  return "rgb(220 38 38)"; // red-600
}

function TrendLine({
  values,
}: {
  values: (number | null)[]; // [d1, d2, d3], 0-100 or null
}) {
  const W = 240;
  const H = 56;
  const PAD_X = 14;
  const PAD_TOP = 10;
  const PAD_BOTTOM = 18;
  const xs = [PAD_X, W / 2, W - PAD_X];
  const yFor = (p: number) =>
    H - PAD_BOTTOM - (Math.max(0, Math.min(100, p)) / 100) * (H - PAD_TOP - PAD_BOTTOM);

  const points = values.map((v, i) =>
    v == null ? null : { x: xs[i], y: yFor(v), v }
  );
  const linePoints = points.filter(
    (p): p is { x: number; y: number; v: number } => p !== null
  );

  // Trend direction (first → last)
  const first = linePoints[0];
  const last = linePoints[linePoints.length - 1];
  const delta = first && last ? last.v - first.v : 0;
  const trendIcon = delta > 1 ? "↗" : delta < -1 ? "↘" : "→";
  const trendColor =
    delta > 1
      ? "text-green-600 dark:text-green-400"
      : delta < -1
      ? "text-red-600 dark:text-red-400"
      : "text-slate-500";

  return (
    <div className="flex items-end justify-between">
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full text-slate-300 dark:text-slate-600"
      >
        {/* Reference line at 70% */}
        <line
          x1={PAD_X}
          y1={yFor(70)}
          x2={W - PAD_X}
          y2={yFor(70)}
          stroke="currentColor"
          strokeDasharray="2 3"
          strokeWidth="1"
        />
        {/* Trend line */}
        {linePoints.length >= 2 && (
          <polyline
            points={linePoints.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="rgb(99 102 241)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {/* Day-number labels */}
        {[1, 2, 3].map((d, i) => (
          <text
            key={`lbl-${d}`}
            x={xs[i]}
            y={H - 4}
            textAnchor="middle"
            fontSize="10"
            fill="currentColor"
          >
            D{d}
          </text>
        ))}
        {/* Points */}
        {points.map((p, i) =>
          p ? (
            <g key={i}>
              <circle
                cx={p.x}
                cy={p.y}
                r="5"
                fill={dotFill(p.v)}
                stroke="white"
                strokeWidth="1.5"
              />
              <text
                x={p.x}
                y={p.y - 9}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill={dotFill(p.v)}
              >
                {p.v}%
              </text>
            </g>
          ) : (
            <circle
              key={i}
              cx={xs[i]}
              cy={H - PAD_BOTTOM}
              r="3"
              fill="currentColor"
              opacity="0.3"
            />
          )
        )}
      </svg>
      {linePoints.length >= 2 && (
        <div className={`ml-2 shrink-0 text-sm font-semibold ${trendColor}`}>
          {trendIcon}
          <span className="ml-0.5">
            {delta > 0 ? "+" : ""}
            {delta}%
          </span>
        </div>
      )}
    </div>
  );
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
          {(() => {
            const dayValues = [1, 2, 3].map((day) => {
              const shift = shifts.find((s) => s.day_number === day);
              const sc = shift ? scorecards[shift.id] : undefined;
              return overallPercent(sc);
            });
            const filled = dayValues.filter((v): v is number => v != null).length;
            if (filled === 0) return null;
            return (
              <div className="mt-2">
                <TrendLine values={dayValues} />
              </div>
            );
          })()}
        </Link>
      ))}
    </div>
  );
}
