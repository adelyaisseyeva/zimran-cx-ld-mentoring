import { useState } from "react";

type Training = {
  key: string;
  title: string;
  description: string;
  accent: string; // Tailwind border + text color name (blue, emerald, etc.)
  icon: React.ReactNode;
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
};

const ACCENTS: Record<
  string,
  { border: string; bg: string; text: string; ring: string }
> = {
  violet: {
    border: "border-l-violet-500",
    bg: "bg-violet-50 dark:bg-violet-950/30",
    text: "text-violet-700 dark:text-violet-300",
    ring: "hover:ring-violet-300",
  },
  blue: {
    border: "border-l-blue-500",
    bg: "bg-blue-50 dark:bg-blue-950/30",
    text: "text-blue-700 dark:text-blue-300",
    ring: "hover:ring-blue-300",
  },
  emerald: {
    border: "border-l-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-950/30",
    text: "text-emerald-700 dark:text-emerald-300",
    ring: "hover:ring-emerald-300",
  },
  rose: {
    border: "border-l-rose-500",
    bg: "bg-rose-50 dark:bg-rose-950/30",
    text: "text-rose-700 dark:text-rose-300",
    ring: "hover:ring-rose-300",
  },
};

const MENTOR_TRAININGS: Training[] = [
  {
    key: "be_a_master_mentor",
    title: "Be a master mentor",
    description: "Core principles, feedback techniques, and how to run a great 3-day mentoring file.",
    accent: "violet",
    icon: Icons.Compass,
  },
];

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
  },
  {
    key: "wrong_emails",
    title: "Wrong Emails",
    description: "Handle incorrect or undelivered email cases.",
    accent: "rose",
    icon: Icons.Mail,
  },
];

export function TrainingPage() {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const allTrainings = [...MENTOR_TRAININGS, ...MENTEE_TRAININGS];
  const active = allTrainings.find((t) => t.key === openKey) ?? null;

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold">Training</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Self-paced training modules. Click any tile to open.
        </p>
      </div>

      <Section heading="Training for Mentors" subheading="Develop your mentoring craft.">
        <Tiles items={MENTOR_TRAININGS} openKey={openKey} onOpen={setOpenKey} />
      </Section>

      <Section heading="Training for Mentees" subheading="Self-paced modules for newbie agents.">
        <Tiles items={MENTEE_TRAININGS} openKey={openKey} onOpen={setOpenKey} />
      </Section>

      {active && <ActivePanel training={active} onClose={() => setOpenKey(null)} />}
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
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          {heading}
        </h2>
        <p className="text-xs text-slate-500">{subheading}</p>
      </div>
      {children}
    </section>
  );
}

function Tiles({
  items,
  openKey,
  onOpen,
}: {
  items: Training[];
  openKey: string | null;
  onOpen: (k: string | null) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => {
        const a = ACCENTS[t.accent];
        const isOpen = openKey === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onOpen(isOpen ? null : t.key)}
            className={`group flex flex-col items-start gap-3 rounded-xl border-l-4 ${a.border} ${a.bg} p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 ${a.ring} ${
              isOpen ? "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900" : ""
            }`}
          >
            <span className={a.text}>{t.icon}</span>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
              {t.description}
            </p>
            <span className={`mt-auto text-xs font-medium ${a.text}`}>
              {isOpen ? "Close ▾" : "Open module ▸"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ActivePanel({
  training,
  onClose,
}: {
  training: Training;
  onClose: () => void;
}) {
  const a = ACCENTS[training.accent];
  return (
    <section
      className={`rounded-xl border-l-4 ${a.border} bg-white p-6 shadow dark:bg-slate-800`}
    >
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
        <button
          type="button"
          onClick={onClose}
          className="rounded border px-3 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          Close
        </button>
      </div>
      <div className="rounded border-2 border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
        Content coming soon — this module hasn't been written yet.
      </div>
    </section>
  );
}
