import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { MasterMentorPlaybook } from "../views/trainings/MasterMentorPlaybook";

type Training = {
  key: string;
  title: string;
  description: string;
  accent: string; // Tailwind border + text color name (blue, emerald, etc.)
  icon: React.ReactNode;
  pdf?: { url: string; filename: string };
  examples?: { url: string; label: string }[];
  iframe?: { url: string };
  component?: string; // key into COMPONENT_REGISTRY for built-in, in-app courses
};

const ICON_CLASS = "h-8 w-8";

const Icons = {
  Compass: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={ICON_CLASS}
    >
      <circle cx="12" cy="12" r="9" />
      <polygon points="14.5,9.5 12,12 9.5,14.5 12,12" />
      <polygon points="14.5,9.5 12,12 9.5,14.5 12,12" fill="currentColor" />
    </svg>
  ),
  Copy: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={ICON_CLASS}
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  ),
  Search: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={ICON_CLASS}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.5-4.5" />
    </svg>
  ),
  Mail: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={ICON_CLASS}
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 7 9-7" />
      <path d="M16 16l3 3M19 16l-3 3" stroke="currentColor" />
    </svg>
  ),
  Shield: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={ICON_CLASS}
    >
      <path d="M12 3l7 3v6c0 4-3 6.5-7 9-4-2.5-7-5-7-9V6z" />
      <path d="M9.5 12l1.8 1.8L15 10" />
    </svg>
  ),
};

const ACCENTS: Record<
  string,
  { border: string; bg: string; text: string; ring: string }
> = {
  violet: {
    border: "border-l-violet-500",
    bg: "bg-violet-50 dark:bg-violet-950/60 dark:ring-1 dark:ring-violet-500/40",
    text: "text-violet-700 dark:text-violet-200",
    ring: "hover:ring-violet-300",
  },
  blue: {
    border: "border-l-blue-500",
    bg: "bg-blue-50 dark:bg-blue-950/60 dark:ring-1 dark:ring-blue-500/40",
    text: "text-blue-700 dark:text-blue-200",
    ring: "hover:ring-blue-300",
  },
  emerald: {
    border: "border-l-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-950/60 dark:ring-1 dark:ring-emerald-500/40",
    text: "text-emerald-700 dark:text-emerald-200",
    ring: "hover:ring-emerald-300",
  },
  rose: {
    border: "border-l-rose-500",
    bg: "bg-rose-50 dark:bg-rose-950/60 dark:ring-1 dark:ring-rose-500/40",
    text: "text-rose-700 dark:text-rose-200",
    ring: "hover:ring-rose-300",
  },
  amber: {
    border: "border-l-amber-500",
    bg: "bg-amber-50 dark:bg-amber-950/60 dark:ring-1 dark:ring-amber-500/40",
    text: "text-amber-700 dark:text-amber-200",
    ring: "hover:ring-amber-300",
  },
};

const MENTOR_TRAININGS: Training[] = [
  {
    key: "be_a_master_mentor",
    title: "Be a master mentor",
    description: "Core principles, feedback techniques, and how to run a great 3-day mentoring file.",
    accent: "violet",
    icon: Icons.Compass,
    iframe: {
      url: "https://mentoring-training-april.vercel.app/course/module/1?user_id=1",
    },
  },
  {
    key: "master_mentor_playbook",
    title: "Master Mentor Playbook",
    description:
      "Run your 3-day file end-to-end: routines, morning trainings, newbie management, calibration, and feedback.",
    accent: "amber",
    icon: Icons.Shield,
    component: "master_mentor_playbook",
  },
];

const COMPONENT_REGISTRY: Record<string, React.ReactNode> = {
  master_mentor_playbook: <MasterMentorPlaybook />,
};

const MENTEE_TRAININGS: Training[] = [
  {
    key: "duplicates",
    title: "Duplicates",
    description: "Identify and handle duplicate tickets cleanly.",
    accent: "blue",
    icon: Icons.Copy,
  },
  {
    key: "background_check",
    title: "Background check",
    description: "Verify user, product, and ticket history before action.",
    accent: "emerald",
    icon: Icons.Search,
    examples: [
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/2381304",
        label: "Background check in Account Why charged, Unsubscribe cases",
      },
      {
        url: "https://support.prosperi.academy/a/tickets/1761922",
        label: "Background check in Bugs - App issue cases",
      },
      {
        url: "https://support.prosperi.academy/a/tickets/1519859",
        label: "Background check in Bugs - Cant login cases",
      },
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/2387041",
        label: "Background check in Refund flow",
      },
    ],
    pdf: {
      url: "/training/background_check_training.pdf",
      filename: "background_check_training.pdf",
    },
  },
  {
    key: "wrong_emails",
    title: "Wrong Emails",
    description: "Handle incorrect or undelivered email cases.",
    accent: "rose",
    icon: Icons.Mail,
    examples: [
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/2067695",
        label: "classic method",
      },
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/2465055",
        label: "name variation",
      },
      {
        url: "https://support.prosperi.academy/a/tickets/691962",
        label: "paypal invoice id",
      },
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/1427890",
        label: "Using Authentication code (6-digit code)",
      },
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/351078",
        label:
          "Using user ID’s if only declined or old transactions are found",
      },
      {
        url: "https://support.prosperi.academy/a/tickets/1371505",
        label:
          "Check Coursiv Junior / SubPilot hubs as well (in case if user texted PayPal email)",
      },
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/2459687",
        label: "PayPal email is showing different",
      },
      {
        url: "https://support-prosperi.freshdesk.com/a/tickets/2465813",
        label: "google play",
      },
    ],
    pdf: {
      url: "/training/wrong_email_training.pdf",
      filename: "wrong_email_training.pdf",
    },
  },
];

export function TrainingPage() {
  const { moduleKey } = useParams<{ moduleKey?: string }>();
  const navigate = useNavigate();
  const [openMenteeKey, setOpenMenteeKey] = useState<string | null>(null);

  if (moduleKey) {
    const isMentee = MENTEE_TRAININGS.some((t) => t.key === moduleKey);
    if (isMentee) {
      // Mentee modules don't have their own page — keep users on /training.
      return <Navigate to="/training" replace />;
    }
    const active =
      MENTOR_TRAININGS.find((t) => t.key === moduleKey) ?? null;
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/training")}
          className="inline-flex items-center gap-1 rounded border px-3 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          ← Back to Training
        </button>
        {active ? (
          <ActivePanel training={active} showHeader={false} />
        ) : (
          <div className="rounded-lg bg-white p-6 text-sm text-slate-500 shadow dark:bg-slate-800">
            Module not found.
          </div>
        )}
      </div>
    );
  }

  const activeMentee = openMenteeKey
    ? MENTEE_TRAININGS.find((t) => t.key === openMenteeKey) ?? null
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold">Training</h1>
      </div>

      <Section heading="Training for Mentors" subheading="Develop your mentoring craft.">
        <Tiles items={MENTOR_TRAININGS} />
      </Section>

      <Section heading="Training for Mentees" subheading="Self-paced modules for newbie agents.">
        <Tiles
          items={MENTEE_TRAININGS}
          openKey={openMenteeKey}
          onSelect={(key) =>
            setOpenMenteeKey((cur) => (cur === key ? null : key))
          }
        />
      </Section>

      {activeMentee && (
        <ActivePanel
          training={activeMentee}
          onClose={() => setOpenMenteeKey(null)}
        />
      )}
    </div>
  );
}

function Section({
  heading,
  subheading,
  children,
}: {
  heading: string;
  subheading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
          {heading}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{subheading}</p>
      </div>
      {children}
    </section>
  );
}

function Tiles({
  items,
  openKey,
  onSelect,
}: {
  items: Training[];
  openKey?: string | null;
  onSelect?: (key: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => {
        const a = ACCENTS[t.accent];
        const isOpen = openKey === t.key;
        const tileClasses = `group flex flex-col items-start gap-3 rounded-xl border-l-4 ${a.border} ${a.bg} p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 ${a.ring} ${
          isOpen
            ? "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900"
            : ""
        }`;
        const inner = (
          <>
            <span className={a.text}>{t.icon}</span>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
              {t.description}
            </p>
            <span className={`mt-auto text-xs font-medium ${a.text}`}>
              {isOpen ? "Close ▾" : "Open module ▸"}
            </span>
          </>
        );
        if (onSelect) {
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onSelect(t.key)}
              className={tileClasses}
            >
              {inner}
            </button>
          );
        }
        return (
          <Link key={t.key} to={`/training/${t.key}`} className={tileClasses}>
            {inner}
          </Link>
        );
      })}
    </div>
  );
}

function ActivePanel({
  training,
  showHeader = true,
  onClose,
}: {
  training: Training;
  showHeader?: boolean;
  onClose?: () => void;
}) {
  const a = ACCENTS[training.accent];
  const [showPreview, setShowPreview] = useState(false);
  const { user } = useAuth();
  const iframeUrl = useMemo(() => {
    if (!training.iframe) return null;
    try {
      const u = new URL(training.iframe.url);
      if (user) u.searchParams.set("user_id", String(user.id));
      return u.toString();
    } catch {
      return training.iframe.url;
    }
  }, [training.iframe, user]);
  return (
    <section
      className={`rounded-xl border-l-4 ${a.border} bg-white p-6 shadow dark:bg-slate-800`}
    >
      {showHeader && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={a.text}>{training.icon}</span>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {training.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {training.description}
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded border px-3 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Close
            </button>
          )}
        </div>
      )}

      {training.component && COMPONENT_REGISTRY[training.component] && (
        <div className="mb-4">{COMPONENT_REGISTRY[training.component]}</div>
      )}

      {training.examples && training.examples.length > 0 && (
        <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
          <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
            Examples
          </h4>
          <ul className="space-y-1.5 text-sm">
            {training.examples.map((ex) => (
              <li key={ex.url} className="flex flex-wrap items-baseline gap-2">
                <a
                  href={ex.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`break-all underline ${a.text} hover:opacity-80`}
                >
                  {ex.url}
                </a>
                <span className="text-slate-500 dark:text-slate-400">
                  — {ex.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {training.iframe && iframeUrl && (
        <div className="mb-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <span className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M10 13a5 5 0 0 1 0-7l1-1a5 5 0 0 1 7 7l-1 1" />
                <path d="M14 11a5 5 0 0 1 0 7l-1 1a5 5 0 0 1-7-7l1-1" />
              </svg>
              Course module
            </span>
            <a
              href={iframeUrl}
              target="_blank"
              rel="noreferrer"
              className={`ml-auto rounded border px-3 py-1 text-sm font-medium ${a.text} hover:bg-white dark:hover:bg-slate-800`}
            >
              Open in new tab ↗
            </a>
          </div>
          <div className="overflow-hidden rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
            <iframe
              title={`${training.title} course module`}
              src={iframeUrl}
              className="h-[80vh] w-full"
              allow="clipboard-read; clipboard-write"
            />
          </div>
        </div>
      )}

      {training.pdf ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <span className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
              {training.pdf.filename}
            </span>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className={`rounded border px-3 py-1 text-sm font-medium ${a.text} hover:bg-white dark:hover:bg-slate-800`}
              >
                {showPreview ? "Hide preview" : "Preview"}
              </button>
              <a
                href={training.pdf.url}
                download={training.pdf.filename}
                className="rounded bg-emerald-600 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Download
              </a>
            </div>
          </div>
          {showPreview && (
            <div className="overflow-hidden rounded-lg border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-900">
              <iframe
                title={`${training.title} preview`}
                src={training.pdf.url}
                className="h-[80vh] w-full"
              />
            </div>
          )}
        </div>
      ) : (
        !training.iframe && !training.component && (
          <div className="rounded border-2 border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            Content coming soon — this module hasn't been written yet.
          </div>
        )
      )}
    </section>
  );
}
