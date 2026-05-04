import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { Mentee, Shift } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatLongDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatShortDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

const TONES: Record<
  "blue" | "emerald" | "violet" | "amber" | "rose" | "cyan",
  { bg: string; text: string; ring: string }
> = {
  blue: {
    bg: "bg-blue-50 dark:bg-blue-950/40",
    text: "text-blue-700 dark:text-blue-200",
    ring: "ring-blue-500/30",
  },
  emerald: {
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    text: "text-emerald-700 dark:text-emerald-200",
    ring: "ring-emerald-500/30",
  },
  violet: {
    bg: "bg-violet-50 dark:bg-violet-950/40",
    text: "text-violet-700 dark:text-violet-200",
    ring: "ring-violet-500/30",
  },
  amber: {
    bg: "bg-amber-50 dark:bg-amber-950/40",
    text: "text-amber-700 dark:text-amber-200",
    ring: "ring-amber-500/30",
  },
  rose: {
    bg: "bg-rose-50 dark:bg-rose-950/40",
    text: "text-rose-700 dark:text-rose-200",
    ring: "ring-rose-500/30",
  },
  cyan: {
    bg: "bg-cyan-50 dark:bg-cyan-950/40",
    text: "text-cyan-700 dark:text-cyan-200",
    ring: "ring-cyan-500/30",
  },
};

type Tone = keyof typeof TONES;

function StatCard({
  label,
  value,
  hint,
  tone,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone: Tone;
  icon?: React.ReactNode;
}) {
  const t = TONES[tone];
  return (
    <div
      className={`rounded-xl ring-1 ${t.ring} ${t.bg} p-4 shadow-sm`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`text-xs font-semibold uppercase tracking-wide ${t.text}`}
        >
          {label}
        </span>
        {icon && <span className={t.text}>{icon}</span>}
      </div>
      <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-50">
        {value}
      </div>
      {hint && (
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </div>
      )}
    </div>
  );
}

const StatIcons = {
  Users: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20v-1.5a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4V20" />
      <circle cx="17" cy="11" r="2.5" />
      <path d="M21 19v-.7a3 3 0 0 0-2.5-3" />
    </svg>
  ),
  Waves: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <path d="M2 8c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2" />
      <path d="M2 14c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2" />
      <path d="M2 20c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2" />
    </svg>
  ),
  Mentors: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <path d="M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
      <path d="M5 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
      <path d="m19 4-1 2-2 1 2 1 1 2 1-2 2-1-2-1z" />
    </svg>
  ),
  Calendar: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </svg>
  ),
  Archive: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
      <path d="M10 13h4" />
    </svg>
  ),
};

export function DashboardPage() {
  const { user } = useAuth();
  const [mentees, setMentees] = useState<Mentee[]>([]);
  const [archived, setArchived] = useState<Mentee[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [m, ar, s, u] = await Promise.all([
          api<{ items: Mentee[] }>("/mentees"),
          api<{ items: Mentee[] }>("/mentees?archived=true").catch(() => ({
            items: [] as Mentee[],
          })),
          api<{ items: Shift[] }>("/shifts"),
          api<{ items: AdminUser[] }>("/users").catch(() => ({
            items: [] as AdminUser[],
          })),
        ]);
        setMentees(m.items);
        setArchived(ar.items);
        setShifts(s.items);
        setUsers(u.items);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const today = todayISO();
  const weekFromToday = addDaysISO(today, 7);

  const mentors = useMemo(
    () => users.filter((u) => u.role === "mentor"),
    [users]
  );

  const myShifts = useMemo(() => {
    if (!user) return [] as Shift[];
    return shifts.filter((s) => s.mentor_id === user.id);
  }, [shifts, user]);

  const myMenteeIds = useMemo(
    () => new Set(myShifts.map((s) => s.mentee_id)),
    [myShifts]
  );

  const myUpcoming = useMemo(
    () =>
      myShifts
        .filter((s) => s.shift_date >= today && s.shift_date <= weekFromToday)
        .sort((a, b) =>
          a.shift_date.localeCompare(b.shift_date) || a.day_number - b.day_number
        )
        .slice(0, 6),
    [myShifts, today, weekFromToday]
  );

  const upcomingShifts = useMemo(
    () =>
      shifts
        .filter((s) => s.shift_date >= today && s.shift_date <= weekFromToday)
        .sort((a, b) =>
          a.shift_date.localeCompare(b.shift_date) || a.day_number - b.day_number
        )
        .slice(0, 8),
    [shifts, today, weekFromToday]
  );

  const todayShiftsCount = useMemo(
    () => shifts.filter((s) => s.shift_date === today).length,
    [shifts, today]
  );

  const wavesBreakdown = useMemo(() => {
    const map = new Map<number | null, number>();
    for (const m of mentees) {
      const w = m.wave ?? null;
      map.set(w, (map.get(w) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === null && b === null) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      return a - b;
    });
  }, [mentees]);

  const menteeById = useMemo(
    () => new Map(mentees.map((m) => [m.id, m])),
    [mentees]
  );
  const userById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const firstName = user?.full_name.trim().split(/\s+/)[0] ?? "there";
  const isMentor = user?.role === "mentor";
  const TONE_BY_INDEX: Tone[] = [
    "blue",
    "emerald",
    "violet",
    "amber",
    "rose",
    "cyan",
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 p-6 text-white shadow-md dark:from-blue-700 dark:to-violet-800">
        <div className="text-sm uppercase tracking-wider text-white/80">
          {formatLongDate(today)}
        </div>
        <h1 className="mt-1 text-3xl font-bold">
          Welcome back, {firstName}!
        </h1>
        <p className="mt-1 text-sm text-white/85">
          {user?.role === "admin"
            ? "Here's what's happening across the team today."
            : "Here's a quick look at your mentees and upcoming shifts."}
        </p>
      </div>

      {loading ? (
        <div className="rounded-lg bg-white p-6 text-sm text-slate-500 shadow dark:bg-slate-800">
          Loading…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label={isMentor ? "My current mentees" : "Current newbies"}
              value={isMentor ? myMenteeIds.size : mentees.length}
              hint={
                isMentor
                  ? `${mentees.length} active across the team`
                  : `${archived.length} archived`
              }
              tone="blue"
              icon={StatIcons.Users}
            />
            <StatCard
              label="Active waves"
              value={
                wavesBreakdown.filter(([w]) => w !== null).length
              }
              hint={
                wavesBreakdown.find(([w]) => w === null)
                  ? `+ ${wavesBreakdown.find(([w]) => w === null)![1]} without wave`
                  : undefined
              }
              tone="violet"
              icon={StatIcons.Waves}
            />
            <StatCard
              label={isMentor ? "My shifts (next 7d)" : "Mentors"}
              value={isMentor ? myUpcoming.length : mentors.length}
              hint={
                isMentor ? `${myShifts.length} all-time` : "team members"
              }
              tone="emerald"
              icon={isMentor ? StatIcons.Calendar : StatIcons.Mentors}
            />
            <StatCard
              label="Shifts today"
              value={todayShiftsCount}
              hint={
                upcomingShifts.length > 0
                  ? `${upcomingShifts.length} in next 7 days`
                  : "no upcoming"
              }
              tone="amber"
              icon={StatIcons.Calendar}
            />
          </div>

          <section className="rounded-xl bg-white p-5 shadow dark:bg-slate-800">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                Waves
              </h2>
              <Link
                to="/mentees"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-300"
              >
                Open mentees →
              </Link>
            </div>
            {wavesBreakdown.length === 0 ? (
              <div className="text-sm text-slate-500">No active mentees.</div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {wavesBreakdown.map(([wave, count], i) => {
                  const tone = TONE_BY_INDEX[i % TONE_BY_INDEX.length];
                  const t = TONES[tone];
                  return (
                    <div
                      key={wave ?? "none"}
                      className={`rounded-lg ${t.bg} p-3 ring-1 ${t.ring}`}
                    >
                      <div
                        className={`text-xs font-semibold uppercase tracking-wide ${t.text}`}
                      >
                        {wave != null ? `Wave ${wave}` : "Without wave"}
                      </div>
                      <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                        {count}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        mentee{count === 1 ? "" : "s"}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl bg-white p-5 shadow dark:bg-slate-800">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                {isMentor ? "My upcoming shifts" : "Upcoming shifts"}
              </h2>
              <Link
                to={isMentor ? "/my-shifts" : "/mentees?view=board"}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-300"
              >
                {isMentor ? "All my shifts →" : "Open board →"}
              </Link>
            </div>
            {(isMentor ? myUpcoming : upcomingShifts).length === 0 ? (
              <div className="text-sm text-slate-500">
                Nothing scheduled in the next 7 days.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 dark:text-slate-300">
                    <th className="py-1.5">Date</th>
                    <th className="py-1.5">Day</th>
                    <th className="py-1.5">Mentee</th>
                    {!isMentor && <th className="py-1.5">Mentor</th>}
                    <th className="py-1.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {(isMentor ? myUpcoming : upcomingShifts).map((s) => {
                    const m = menteeById.get(s.mentee_id);
                    const mentor = userById.get(s.mentor_id);
                    return (
                      <tr key={s.id} className="border-t">
                        <td className="py-1.5">{formatShortDate(s.shift_date)}</td>
                        <td className="py-1.5">Day {s.day_number}</td>
                        <td className="py-1.5">
                          {m?.full_name ?? `#${s.mentee_id}`}
                        </td>
                        {!isMentor && (
                          <td className="py-1.5">
                            {mentor?.full_name ?? `#${s.mentor_id}`}
                          </td>
                        )}
                        <td className="py-1.5">
                          <Link
                            to={`/mentees/${s.mentee_id}`}
                            className="text-blue-600 hover:underline dark:text-blue-300"
                          >
                            Open scorecard
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>

          {!isMentor && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <StatCard
                label="Total shifts"
                value={shifts.length}
                hint="all-time"
                tone="cyan"
                icon={StatIcons.Calendar}
              />
              <StatCard
                label="Archived mentees"
                value={archived.length}
                hint="alumni"
                tone="rose"
                icon={StatIcons.Archive}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
