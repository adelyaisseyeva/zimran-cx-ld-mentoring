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

function overallPercent(scorecard: Scorecard | undefined): number | null {
  if (!scorecard) return null;
  const scores = scorecard.criteria
    .map((c) => c.score)
    .filter((s): s is number => s != null);
  if (scores.length === 0) return null;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round((avg / 5) * 100);
}

function dotFill(p: number): string {
  if (p > 90) return "rgb(22 163 74)";
  if (p >= 70) return "rgb(217 119 6)";
  return "rgb(220 38 38)";
}

function trendColor(delta: number): string {
  if (delta > 1) return "text-green-700 dark:text-green-300";
  if (delta < -1) return "text-red-700 dark:text-red-300";
  return "text-slate-500";
}

function TrendChart({ values }: { values: (number | null)[] }) {
  const W = 480;
  const H = 100;
  const PAD_X = 36;
  const PAD_TOP = 18;
  const PAD_BOTTOM = 28;
  const xs = [PAD_X, W / 2, W - PAD_X];
  const yFor = (p: number) =>
    H -
    PAD_BOTTOM -
    (Math.max(0, Math.min(100, p)) / 100) * (H - PAD_TOP - PAD_BOTTOM);

  const points = values.map((v, i) =>
    v == null ? null : { x: xs[i], y: yFor(v), v }
  );
  const linePoints = points.filter(
    (p): p is { x: number; y: number; v: number } => p !== null
  );
  if (linePoints.length === 0) return null;

  const first = linePoints[0];
  const last = linePoints[linePoints.length - 1];
  const delta = first && last ? last.v - first.v : 0;
  const trendIcon = delta > 1 ? "↗" : delta < -1 ? "↘" : "→";

  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm dark:bg-slate-800">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          3-day overall trend
        </h3>
        {linePoints.length >= 2 && (
          <div className={`text-base font-semibold ${trendColor(delta)}`}>
            {trendIcon}{" "}
            <span>
              {delta > 0 ? "+" : ""}
              {delta}%
            </span>
            <span className="ml-2 text-xs font-normal text-slate-500">
              Day 1 → Day 3
            </span>
          </div>
        )}
      </div>
      <svg
        width="100%"
        viewBox={`0 0 ${W} ${H}`}
        className="text-slate-300 dark:text-slate-600"
      >
        {[0, 50, 70, 90, 100].map((g) => (
          <line
            key={g}
            x1={PAD_X}
            y1={yFor(g)}
            x2={W - PAD_X}
            y2={yFor(g)}
            stroke="currentColor"
            strokeOpacity={g === 70 || g === 90 ? "0.5" : "0.15"}
            strokeDasharray={g === 70 || g === 90 ? "4 3" : "0"}
            strokeWidth="1"
          />
        ))}
        {[0, 50, 100].map((g) => (
          <text
            key={`y-${g}`}
            x={PAD_X - 6}
            y={yFor(g) + 3}
            textAnchor="end"
            fontSize="9"
            fill="currentColor"
          >
            {g}%
          </text>
        ))}
        {linePoints.length >= 2 && (
          <polyline
            points={linePoints.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="rgb(99 102 241)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {[1, 2, 3].map((d, i) => (
          <text
            key={`xl-${d}`}
            x={xs[i]}
            y={H - 8}
            textAnchor="middle"
            fontSize="11"
            fontWeight="500"
            fill="currentColor"
          >
            Day {d}
          </text>
        ))}
        {points.map((p, i) =>
          p ? (
            <g key={i}>
              <circle
                cx={p.x}
                cy={p.y}
                r="6"
                fill={dotFill(p.v)}
                stroke="white"
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={p.y - 11}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={dotFill(p.v)}
              >
                {p.v}%
              </text>
            </g>
          ) : (
            <circle
              key={i}
              cx={xs[i]}
              cy={yFor(0)}
              r="3"
              fill="currentColor"
              opacity="0.3"
            />
          )
        )}
      </svg>
    </div>
  );
}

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

      {(() => {
        const dayValues = [1, 2, 3].map((day) => {
          const shift = shifts.find((s) => s.day_number === day);
          const sc = shift ? scorecards[shift.id] : undefined;
          return overallPercent(sc);
        });
        const filled = dayValues.filter((v): v is number => v != null).length;
        if (filled === 0) return null;
        return (
          <div className="mb-6">
            <TrendChart values={dayValues} />
          </div>
        );
      })()}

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
