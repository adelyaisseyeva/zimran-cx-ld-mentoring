import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";

type Notif = {
  id: number;
  type: string;
  payload_json: {
    shift_date?: string;
    shift_count?: number;
    mentee_id?: number;
    mentee_name?: string;
    day_number?: number;
    by_user_name?: string;
  };
  read_at: string | null;
  created_at: string;
};

function linkFor(n: Notif): string {
  const p = n.payload_json;
  if (
    (n.type === "scorecard_submitted" ||
      n.type === "scorecard_edited_after_submit") &&
    p.mentee_id
  ) {
    return `/mentees/${p.mentee_id}`;
  }
  if (n.type === "day_all_submitted") {
    return "/mentees?view=board";
  }
  return "/mentees";
}

type TypeStyle = {
  border: string;
  iconBg: string;
  iconText: string;
  unreadBg: string;
  icon: React.ReactNode;
};

const ICON_CLASS = "h-4 w-4";

const TYPE_STYLES: Record<string, TypeStyle> = {
  scorecard_submitted: {
    border: "border-l-blue-500",
    iconBg: "bg-blue-100 dark:bg-blue-900/40",
    iconText: "text-blue-700 dark:text-blue-200",
    unreadBg: "bg-blue-50 dark:bg-blue-950/40",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={ICON_CLASS}
      >
        <path d="M12 4v12" />
        <path d="m6 10 6-6 6 6" />
        <path d="M5 20h14" />
      </svg>
    ),
  },
  scorecard_edited_after_submit: {
    border: "border-l-amber-500",
    iconBg: "bg-amber-100 dark:bg-amber-900/40",
    iconText: "text-amber-700 dark:text-amber-200",
    unreadBg: "bg-amber-50 dark:bg-amber-950/40",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={ICON_CLASS}
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z" />
      </svg>
    ),
  },
  day_all_submitted: {
    border: "border-l-emerald-500",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
    iconText: "text-emerald-700 dark:text-emerald-200",
    unreadBg: "bg-emerald-50 dark:bg-emerald-950/40",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={ICON_CLASS}
      >
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 9h18M8 3v4M16 3v4" />
        <path d="m9 14 2 2 4-4" />
      </svg>
    ),
  },
};

const FALLBACK_STYLE: TypeStyle = {
  border: "border-l-slate-400",
  iconBg: "bg-slate-200 dark:bg-slate-700",
  iconText: "text-slate-700 dark:text-slate-200",
  unreadBg: "bg-slate-50 dark:bg-slate-900",
  icon: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={ICON_CLASS}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  ),
};

function styleFor(type: string): TypeStyle {
  return TYPE_STYLES[type] ?? FALLBACK_STYLE;
}

function notifTitle(n: Notif): string {
  if (n.type === "scorecard_submitted") return "Scorecard submitted";
  if (n.type === "scorecard_edited_after_submit")
    return "Submitted scorecard edited";
  if (n.type === "day_all_submitted") return "Day complete";
  return n.type.replace(/_/g, " ");
}

function notifBody(n: Notif): string {
  const p = n.payload_json;
  if (n.type === "scorecard_submitted") {
    return `${p.by_user_name ?? "Mentor"} submitted ${
      p.mentee_name ?? "a mentee"
    } · Day ${p.day_number ?? "?"} · ${p.shift_date ?? ""}`;
  }
  if (n.type === "scorecard_edited_after_submit") {
    return `${p.by_user_name ?? "Mentor"} re-edited ${
      p.mentee_name ?? "a mentee"
    } · Day ${p.day_number ?? "?"} · ${p.shift_date ?? ""}`;
  }
  if (n.type === "day_all_submitted") {
    return `All scorecards submitted for ${p.shift_date ?? ""}`;
  }
  return "";
}

function relativeTime(iso: string): string {
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function NotificationsBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const load = async () => {
    if (user?.role !== "admin") return;
    const r = await api<{ items: Notif[] }>("/notifications");
    setItems(r.items);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (user?.role !== "admin") return null;

  const unread = items.filter((n) => !n.read_at).length;

  const openNotification = (n: Notif) => {
    if (!n.read_at) {
      // Fire and forget — UX shouldn't wait on the read PATCH before navigating.
      api(`/notifications/${n.id}/read`, { method: "POST" })
        .then(() => load())
        .catch(() => {});
    }
    setOpen(false);
    navigate(linkFor(n));
  };

  const markAllRead = async () => {
    const targets = items.filter((n) => !n.read_at);
    if (targets.length === 0) return;
    await Promise.all(
      targets.map((n) =>
        api(`/notifications/${n.id}/read`, { method: "POST" })
      )
    );
    await load();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ""}`}
        className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 py-0.5 text-[10px] font-bold leading-none text-white shadow ring-2 ring-white dark:ring-slate-800">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-20 w-96 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-baseline gap-2">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-100">
                Notifications
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {items.length === 0
                  ? "0"
                  : `${unread} unread · ${items.length} total`}
              </span>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-300"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-2">
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                <span className="text-3xl" aria-hidden>
                  🌱
                </span>
                <span>You're all caught up.</span>
              </div>
            ) : (
              items.map((n) => {
                const s = styleFor(n.type);
                const unreadRow = !n.read_at;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => openNotification(n)}
                    className={`mb-1 flex w-full items-start gap-3 rounded-lg border-l-4 ${
                      s.border
                    } px-3 py-2.5 text-left transition ${
                      unreadRow
                        ? `${s.unreadBg} hover:brightness-95 dark:hover:brightness-110`
                        : "bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${s.iconBg} ${s.iconText}`}
                    >
                      {s.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            unreadRow
                              ? "text-slate-900 dark:text-slate-50"
                              : "text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {notifTitle(n)}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                          {relativeTime(n.created_at)}
                        </span>
                      </div>
                      {notifBody(n) && (
                        <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-300">
                          {notifBody(n)}
                        </p>
                      )}
                    </div>
                    {unreadRow && (
                      <span
                        className="mt-2 inline-block h-2 w-2 shrink-0 rounded-full bg-blue-500"
                        aria-label="unread"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
