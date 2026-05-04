import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";
import { PhoenixForDay, currentMentoringDay } from "../components/PhoenixIcons";
import { CRITERIA, THEMES } from "../views/MenteesDetailView";

const DAY_TITLES: Record<1 | 2 | 3, string> = {
  1: "Ashes",
  2: "Fledgling",
  3: "True Phoenix",
};

function dayPercent(sc: Scorecard | undefined): number | null {
  if (!sc) return null;
  const scores = sc.criteria
    .map((c) => c.score)
    .filter((s): s is number => s != null);
  if (scores.length === 0) return null;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round((avg / 5) * 100);
}

function scoreToPercent(score: number | null | undefined): number | null {
  if (score == null) return null;
  return Math.round((score / 5) * 100);
}

function percentColor(p: number | null): string {
  if (p == null) return "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300";
  if (p > 90) return "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200";
  if (p >= 70) return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200";
  return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200";
}

function ScoreBadge({
  percent,
  score,
  size = "md",
}: {
  percent: number | null;
  score: number | null | undefined;
  size?: "sm" | "md";
}) {
  const cls =
    size === "sm"
      ? "h-7 min-w-[3.5rem] px-2 text-xs"
      : "h-9 min-w-[5rem] px-3 text-sm";
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold ${cls} ${percentColor(
        percent
      )}`}
    >
      {percent != null ? `${percent}%` : "—"}
      {score != null && (
        <span className="ml-1 opacity-70">· {score}/5</span>
      )}
    </span>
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
          onClick={() => navigate("/mentees?view=cards")}
          className="inline-flex items-center gap-1 rounded border px-3 py-1 text-sm hover:bg-slate-50"
        >
          ← Back to Mentees (Cards)
        </button>
      </div>
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {(() => {
            const day = currentMentoringDay(shifts);
            return (
              <div className="flex flex-col items-center">
                <PhoenixForDay day={day} className="h-20 w-20" />
                <span className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Day {day} · {DAY_TITLES[day]}
                </span>
              </div>
            );
          })()}
          <div>
            <h1 className="text-2xl font-bold">{mentee.full_name}</h1>
            <div className="text-slate-600">
              {mentee.property.name} · started {mentee.mentoring_start_date}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            to="/mentees?view=cards"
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

      <div className="space-y-8">
        {[1, 2, 3].map((day) => {
          const shift = shifts.find((s) => s.day_number === day);
          const sc = shift ? scorecards[shift.id] : undefined;
          const byKey = new Map(
            (sc?.criteria ?? []).map((c) => [c.criterion_key, c])
          );
          const dayPct = dayPercent(sc);
          return (
            <section key={day} className="border-t pt-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PhoenixForDay day={day as 1 | 2 | 3} className="h-10 w-10" />
                  <div>
                    <h2 className="text-lg font-semibold">
                      Day {day} ·{" "}
                      <span className="text-slate-500">
                        {DAY_TITLES[day as 1 | 2 | 3]}
                      </span>
                    </h2>
                    <div className="text-sm text-slate-500">
                      {shift ? (
                        <>
                          {shift.shift_date} · status:{" "}
                          {sc?.status ?? "not started"}
                        </>
                      ) : (
                        "no shift assigned"
                      )}
                    </div>
                  </div>
                </div>
                <ScoreBadge percent={dayPct} score={null} />
              </div>

              {shift ? (
                <>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {CRITERIA.map((info) => {
                      const c = byKey.get(info.key);
                      const pct = scoreToPercent(c?.score);
                      return (
                        <div
                          key={info.key}
                          className={`criterion-tile flex flex-col rounded-lg border ${info.theme.border} ${info.theme.bg} p-3`}
                        >
                          <div className="mb-2 flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className={info.theme.iconColor}>
                                {info.theme.icon}
                              </span>
                              <div>
                                <div className="criterion-label text-sm font-semibold">
                                  {info.label}
                                </div>
                                <div className="criterion-sublabel text-[11px] leading-tight">
                                  {info.sublabel}
                                </div>
                              </div>
                            </div>
                            <ScoreBadge
                              percent={pct}
                              score={c?.score ?? null}
                              size="sm"
                            />
                          </div>
                          <div className="criterion-input min-h-[40px] whitespace-pre-wrap rounded bg-white/70 px-2 py-1.5 text-xs leading-snug dark:bg-slate-900/40">
                            {c?.comment || (
                              <span className="text-slate-400">No notes</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div
                      className={`criterion-tile flex flex-col rounded-lg border ${THEMES.strengths.border} ${THEMES.strengths.bg} p-3`}
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span className={THEMES.strengths.iconColor}>
                          {THEMES.strengths.icon}
                        </span>
                        <div className="criterion-label text-sm font-bold">
                          Strengths
                        </div>
                      </div>
                      <div className="criterion-input min-h-[60px] whitespace-pre-wrap rounded bg-white/70 px-3 py-2 text-sm leading-relaxed dark:bg-slate-900/40">
                        {sc?.strengths || (
                          <span className="text-slate-400">No notes</span>
                        )}
                      </div>
                    </div>
                    <div
                      className={`criterion-tile flex flex-col rounded-lg border ${THEMES.areas_for_improvement.border} ${THEMES.areas_for_improvement.bg} p-3`}
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span className={THEMES.areas_for_improvement.iconColor}>
                          {THEMES.areas_for_improvement.icon}
                        </span>
                        <div className="criterion-label text-sm font-bold">
                          Areas for improvement
                        </div>
                      </div>
                      <div className="criterion-input min-h-[60px] whitespace-pre-wrap rounded bg-white/70 px-3 py-2 text-sm leading-relaxed dark:bg-slate-900/40">
                        {sc?.areas_for_improvement || (
                          <span className="text-slate-400">No notes</span>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">
                  No shift assigned for this day yet.
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
