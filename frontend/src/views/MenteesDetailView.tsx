import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { useDebouncedCallback } from "../hooks/useDebouncedCallback";
import type { Mentee, Scorecard, Shift } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };
type Topic = {
  id: number;
  day_number: number;
  label: string;
  display_order: number;
  is_active: boolean;
  example: string | null;
};
type TopicResponse = {
  id: number;
  topic_id: number;
  status: "covered" | "not_covered";
  reason: string | null;
};

type CriterionTheme = {
  border: string; // Tailwind class for left border color
  bg: string; // soft tinted background
  iconColor: string; // icon stroke/fill color (no chip frame)
  icon: React.ReactNode;
};

type CriterionInfo = {
  key: string;
  label: string;
  sublabel: string;
  description: string;
  markers: { score: 1 | 3 | 5; text: string }[];
  theme: CriterionTheme;
};

const iconClass = "h-6 w-6";

const TechIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
);
const ToneIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);
const AttentionIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const LearningIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
    <polyline points="16 7 22 7 22 13" />
  </svg>
);
const PaceIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);
const DisciplineIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

const StrengthsIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <path d="M12 2 14.5 8.5 21 9.3 16 14 17.5 21 12 17.5 6.5 21 8 14 3 9.3 9.5 8.5z" />
  </svg>
);
const AreasIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 7v5l3 3" />
  </svg>
);

export const THEMES: Record<string, CriterionTheme> = {
  tech_proficiency: {
    border: "border-l-4 border-l-blue-500",
    bg: "bg-blue-50 dark:bg-blue-950/50",
    iconColor: "text-blue-600 dark:text-blue-200",
    icon: TechIcon,
  },
  tone_cascades: {
    border: "border-l-4 border-l-pink-500",
    bg: "bg-pink-50 dark:bg-pink-950/50",
    iconColor: "text-pink-600 dark:text-pink-200",
    icon: ToneIcon,
  },
  attention: {
    border: "border-l-4 border-l-amber-500",
    bg: "bg-amber-50 dark:bg-amber-950/50",
    iconColor: "text-amber-600 dark:text-amber-200",
    icon: AttentionIcon,
  },
  learning_curve: {
    border: "border-l-4 border-l-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-950/50",
    iconColor: "text-emerald-600 dark:text-emerald-200",
    icon: LearningIcon,
  },
  productivity_pace: {
    border: "border-l-4 border-l-cyan-500",
    bg: "bg-cyan-50 dark:bg-cyan-950/50",
    iconColor: "text-cyan-600 dark:text-cyan-200",
    icon: PaceIcon,
  },
  discipline_engagement: {
    border: "border-l-4 border-l-indigo-500",
    bg: "bg-indigo-50 dark:bg-indigo-950/50",
    iconColor: "text-indigo-600 dark:text-indigo-200",
    icon: DisciplineIcon,
  },
  strengths: {
    border: "border-l-4 border-l-teal-500",
    bg: "bg-teal-50 dark:bg-teal-950/50",
    iconColor: "text-teal-600 dark:text-teal-200",
    icon: StrengthsIcon,
  },
  areas_for_improvement: {
    border: "border-l-4 border-l-rose-500",
    bg: "bg-rose-50 dark:bg-rose-950/50",
    iconColor: "text-rose-600 dark:text-rose-200",
    icon: AreasIcon,
  },
};

export const CRITERIA: CriterionInfo[] = [
  {
    key: "tech_proficiency",
    label: "Tech Proficiency",
    sublabel: "KB, Flows, Background check",
    description:
      "Правильное использование инструментов и выбор нужного процесса (Refund, Unsub и т.д.).",
    markers: [
      { score: 1, text: "Путает флоу; не делает BG check; не ищет в KB." },
      { score: 3, text: "Знает базу, но иногда путает системы или шаги." },
      { score: 5, text: "Верный выбор флоу; полный BG check; уверенно юзает KB." },
    ],
    theme: THEMES.tech_proficiency,
  },
  {
    key: "tone_cascades",
    label: "Tone & Cascades",
    sublabel: "Blending, Empathy, Grammar",
    description:
      "Качество текста, умение грамотно сочетать каскады и проявлять эмпатию.",
    markers: [
      { score: 1, text: "Ошибки в каскадах; сухой текст; нет эмпатии." },
      { score: 3, text: "Copy-Paste без адаптации; эмпатия слабая." },
      { score: 5, text: "Мастерский blending каскадов; текст живой и грамотный." },
    ],
    theme: THEMES.tone_cascades,
  },
  {
    key: "attention",
    label: "Attention",
    sublabel: "Property, Details, Safety",
    description:
      "Зоркость агента: правильное определение продукта (Property) и всех деталей кейса.",
    markers: [
      { score: 1, text: "Путает Property; не замечает очевидных несостыковок." },
      { score: 3, text: "Видит суть, но упускает нюансы кейса без подсказки." },
      {
        score: 5,
        text: "Предельно внимателен: всегда верно определяет Property и детали.",
      },
    ],
    theme: THEMES.attention,
  },
  {
    key: "learning_curve",
    label: "Learning Curve",
    sublabel: "No Recidivism, Feedback",
    description:
      "Скорость обучения и способность не повторять старые ошибки после фидбэка.",
    markers: [
      { score: 1, text: "Рецидивы 3+ раза; игнорирует фидбэк ментора." },
      { score: 3, text: "Исправляет ошибку сейчас, но может повторить её снова." },
      { score: 5, text: "Принимает фидбэк сразу; нет повторов старых ошибок." },
    ],
    theme: THEMES.learning_curve,
  },
  {
    key: "productivity_pace",
    label: "Productivity & Pace",
    sublabel: "Handling time, Slack",
    description:
      "Скорость обработки очереди и быстрота реакции на сообщения в Slack.",
    markers: [
      { score: 1, text: "1 тикет в час; «зависает»; игнорирует Slack." },
      { score: 3, text: "Темп чуть ниже среднего из-за частых перепроверок себя." },
      { score: 5, text: "Нормальный рабочий темп; быстро отвечает в Slack." },
    ],
    theme: THEMES.productivity_pace,
  },
  {
    key: "discipline_engagement",
    label: "Discipline & Engagement",
    sublabel: "Break Protocol, Engagement",
    description: "Соблюдение правил команды и активность на тренингах/в чате.",
    markers: [
      {
        score: 1,
        text:
          "Нарушает Break Protocol; пассивен; не пишет в чат, не подключился на синки.",
      },
      {
        score: 3,
        text:
          "Иногда забывает писать в чат (Out/Back); вовлечен средне, опоздывает на синки.",
      },
      {
        score: 5,
        text:
          "Четкий Break Protocol; проактивен на тренингах и в чате, своевременное подключение к синкам.",
      },
    ],
    theme: THEMES.discipline_engagement,
  },
];

function CriterionInfoTooltip({ info }: { info: CriterionInfo }) {
  return (
    <span className="group relative inline-flex items-center">
      <span
        aria-label="Info"
        className="ml-1 inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-slate-300 text-[10px] font-semibold text-slate-500"
      >
        i
      </span>
      <span className="pointer-events-none invisible absolute left-5 top-0 z-20 w-80 -translate-y-1/3 rounded-lg bg-slate-900 p-3 text-xs text-white shadow-xl opacity-0 transition group-hover:visible group-hover:opacity-100">
        <span className="block font-semibold">{info.label}</span>
        <span className="mt-0.5 block text-slate-400">{info.sublabel}</span>
        <span className="mt-2 block leading-relaxed">{info.description}</span>
        <span className="mt-2 block space-y-1">
          {info.markers.map((m) => (
            <span key={m.score} className="block">
              <span className="mr-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-700 text-[10px] font-bold">
                {m.score}
              </span>
              {m.text}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)}/${y}`;
}

function StatusPill({
  status,
}: {
  status: "draft" | "submitted" | "locked" | null;
}) {
  if (status === "submitted") {
    return (
      <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
        Submitted
      </span>
    );
  }
  if (status === "locked") {
    return (
      <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-900/40 dark:text-green-200">
        Done
      </span>
    );
  }
  if (status === "draft") {
    return (
      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
        Draft
      </span>
    );
  }
  return (
    <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
      Not started
    </span>
  );
}

function AISummaryBlock({
  shiftId,
  scorecard,
  disabled,
}: {
  shiftId: number | null;
  scorecard: Scorecard | null;
  disabled: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    if (!shiftId) return;
    setLoading(true);
    setError(null);
    try {
      const r = await api<{ summary: string }>(
        `/scorecards/by-shift/${shiftId}/summary`,
        { method: "POST" }
      );
      setSummary(r.summary);
    } catch (err) {
      const e = err as { status: number; details?: { detail?: string } };
      setError(e.details?.detail || `Failed (${e.status})`);
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const noContent =
    !scorecard ||
    (!scorecard.strengths &&
      !scorecard.areas_for_improvement &&
      scorecard.criteria.every((c) => !c.score && !c.comment));

  return (
    <div className="mt-6">
      <div className="overflow-hidden rounded-xl border-2 border-violet-300 bg-gradient-to-br from-violet-50 to-fuchsia-50 dark:border-violet-700 dark:from-slate-800 dark:to-slate-800">
        <div className="flex items-center justify-between bg-violet-500/15 px-4 py-2 dark:bg-violet-900/40">
          <div className="flex items-center gap-2">
            <span className="text-violet-700 dark:text-violet-200">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6"
              >
                <path d="M12 3v3M5.6 5.6l2.1 2.1M3 12h3M5.6 18.4l2.1-2.1M12 18v3M16.3 16.3l2.1 2.1M18 12h3M16.3 7.7l2.1-2.1" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </span>
            <div className="text-base font-bold text-violet-900 dark:text-violet-100">
              AI message for the mentee
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={generate}
              disabled={disabled || loading || noContent}
              className="rounded bg-violet-600 px-3 py-1 text-sm font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Generating…"
                : summary
                ? "Regenerate"
                : "Generate"}
            </button>
            {summary && (
              <button
                type="button"
                onClick={copy}
                className="rounded border border-violet-300 bg-white px-3 py-1 text-sm font-medium text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:bg-slate-800 dark:text-violet-200"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            )}
          </div>
        </div>
        <div className="px-4 py-3">
          {noContent && !summary && (
            <p className="text-sm text-slate-500">
              Fill in some scores or notes above first — the AI uses your data
              to draft the message.
            </p>
          )}
          {error && (
            <p className="rounded bg-red-50 p-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
              {error}
            </p>
          )}
          {summary ? (
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="min-h-[180px] w-full rounded border bg-white px-3 py-2 text-sm leading-relaxed dark:bg-slate-900"
              placeholder="Generated message will appear here…"
            />
          ) : (
            !error &&
            !noContent && (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Click <span className="font-medium">Generate</span> to draft a
                ~150-word feedback message based on your scores, notes,
                strengths, and areas for improvement. You can edit it before
                copying.
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function ExampleText({ text }: { text: string }) {
  // Split on URLs and render those as <a>; everything else stays text.
  const urlRe = /(https?:\/\/\S+)/g;
  const parts = text.split(urlRe);
  return (
    <>
      {parts.map((p, i) =>
        urlRe.test(p) ? (
          <a
            key={i}
            href={p}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 underline hover:text-blue-800"
          >
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

export function MenteesDetailView({
  mentees,
  mentorFilter = "all",
}: {
  mentees: Mentee[];
  mentorFilter?: number | "all";
}) {
  const { user } = useAuth();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [mentors, setMentors] = useState<AdminUser[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicResponses, setTopicResponses] = useState<Record<number, TopicResponse>>({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingAfterSubmit, setEditingAfterSubmit] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [openDays, setOpenDays] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
  });

  useEffect(() => {
    (async () => {
      const s = await api<{ items: Shift[] }>("/shifts");
      const u = await api<{ items: AdminUser[] }>("/users");
      setShifts(s.items);
      setMentors(u.items);
      if (s.items.length > 0 && selectedShiftId === null) {
        setSelectedShiftId(s.items[0].id);
      }
    })();
  }, []);

  useEffect(() => {
    setEditingAfterSubmit(false);
    setSubmitError(null);
    if (selectedShiftId === null) {
      setScorecard(null);
      setTopics([]);
      setTopicResponses({});
      return;
    }
    const shift = shifts.find((s) => s.id === selectedShiftId);
    (async () => {
      try {
        const sc = await api<Scorecard>(`/scorecards/by-shift/${selectedShiftId}`);
        setScorecard(sc);
      } catch {
        setScorecard(null);
      }
      if (shift) {
        const t = await api<{ items: Topic[] }>(
          `/topics?day_number=${shift.day_number}&active_only=true`
        );
        setTopics(t.items);
        const r = await api<{ items: TopicResponse[] }>(
          `/shifts/${selectedShiftId}/topic-responses`
        );
        const map: Record<number, TopicResponse> = {};
        r.items.forEach((x) => (map[x.topic_id] = x));
        setTopicResponses(map);
      }
    })();
  }, [selectedShiftId, shifts]);

  const menteeById = new Map(mentees.map((m) => [m.id, m]));
  const mentorById = new Map(mentors.map((u) => [u.id, u]));

  const rows = shifts
    .filter((s) => mentorFilter === "all" || s.mentor_id === mentorFilter)
    .map((s) => ({
      shift: s,
      mentee: menteeById.get(s.mentee_id),
      mentor: mentorById.get(s.mentor_id),
    }))
    .filter((r) => r.mentee && r.mentor)
    .filter((r) =>
      r.mentee!.full_name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const byMentor = a.mentor!.full_name.localeCompare(b.mentor!.full_name);
      if (byMentor !== 0) return byMentor;
      const byMentee = a.mentee!.full_name.localeCompare(b.mentee!.full_name);
      if (byMentee !== 0) return byMentee;
      return a.shift.day_number - b.shift.day_number;
    });

  const selected = rows.find((r) => r.shift.id === selectedShiftId);
  const criteriaByKey = new Map(
    (scorecard?.criteria ?? []).map((c) => [c.criterion_key, c])
  );

  const hasEditPermission =
    !!selected &&
    !!user &&
    scorecard?.status !== "locked" &&
    (user.role === "admin" ||
      (user.role === "mentor" && selected.shift.mentor_id === user.id));

  // Once submitted, fields lock until the user clicks Edit.
  const isSubmitted = scorecard?.status === "submitted";
  const canEdit =
    hasEditPermission && (!isSubmitted || editingAfterSubmit);

  const debouncedSave = useDebouncedCallback(async (patch: object) => {
    if (!selectedShiftId) return;
    setSaving(true);
    try {
      const updated = await api<Scorecard>(`/scorecards/by-shift/${selectedShiftId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setScorecard(updated);
    } finally {
      setSaving(false);
    }
  }, 600);

  const updateCriterion = (key: string, patch: { score?: number | null; comment?: string }) => {
    if (!scorecard) return;
    const next = scorecard.criteria.map((c) =>
      c.criterion_key === key ? { ...c, ...patch } : c
    );
    setScorecard({ ...scorecard, criteria: next });
    debouncedSave({ criteria: [{ criterion_key: key, ...patch }] });
  };

  const updateField = (
    field: "strengths" | "areas_for_improvement",
    value: string
  ) => {
    if (!scorecard) return;
    setScorecard({ ...scorecard, [field]: value });
    debouncedSave({ [field]: value });
  };

  const upsertTopicResponse = async (
    topicId: number,
    status: "covered" | "not_covered"
  ) => {
    if (!selectedShiftId) return;
    setSaving(true);
    try {
      const r = await api<TopicResponse>(
        `/shifts/${selectedShiftId}/topic-responses`,
        {
          method: "PUT",
          body: JSON.stringify({ topic_id: topicId, status }),
        }
      );
      setTopicResponses((prev) => ({ ...prev, [topicId]: r }));
    } finally {
      setSaving(false);
    }
  };

  const submitScorecard = async () => {
    if (!selectedShiftId) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const updated = await api<Scorecard>(
        `/scorecards/by-shift/${selectedShiftId}/submit`,
        { method: "POST" }
      );
      setScorecard(updated);
      setEditingAfterSubmit(false);
    } catch (err) {
      const e = err as {
        status: number;
        details?: { errors?: { field: string; message: string }[]; detail?: unknown };
      };
      const errs = e.details?.errors;
      if (errs && errs.length > 0) {
        setSubmitError(
          `Cannot submit yet — fill in: ${errs
            .map((x) => `${x.field} (${x.message})`)
            .join("; ")}`
        );
      } else {
        setSubmitError(
          `Submit failed (${e.status}): ${JSON.stringify(e.details?.detail ?? e)}`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const setAllTopicResponses = async (status: "covered" | "not_covered") => {
    if (!selectedShiftId || topics.length === 0) return;
    setSaving(true);
    try {
      const updates = await Promise.all(
        topics.map((t) =>
          api<TopicResponse>(`/shifts/${selectedShiftId}/topic-responses`, {
            method: "PUT",
            body: JSON.stringify({ topic_id: t.id, status }),
          })
        )
      );
      const next: Record<number, TopicResponse> = {};
      for (const r of updates) next[r.topic_id] = r;
      setTopicResponses(next);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-[280px_1fr] gap-0 overflow-hidden rounded-lg bg-white shadow">
      <aside className="border-r p-4">
        <input
          className="mb-3 w-full rounded border px-3 py-2 text-sm"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {rows.length === 0 ? (
          <div className="px-3 py-2 text-sm text-slate-500">
            No shifts to show
          </div>
        ) : (
          <div className="space-y-3">
            {[1, 2, 3].map((day) => {
              const dayRows = rows.filter((r) => r.shift.day_number === day);
              if (dayRows.length === 0) return null;
              const isOpen = openDays[day];
              return (
                <div key={day}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenDays((prev) => ({ ...prev, [day]: !prev[day] }))
                    }
                    className="flex w-full items-center justify-between rounded bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <span>
                      Day {day}{" "}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        ({dayRows.length})
                      </span>
                    </span>
                    <span className="text-slate-400">{isOpen ? "▾" : "▸"}</span>
                  </button>
                  {isOpen && (
                    <ul className="mt-1 space-y-1">
                      {dayRows.map(({ shift, mentee, mentor }) => {
                        const active = shift.id === selectedShiftId;
                        return (
                          <li key={shift.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedShiftId(shift.id)}
                              className={`detail-sidebar-row ${
                                active ? "is-active" : ""
                              } block w-full rounded px-3 py-2 text-left`}
                            >
                              <div className="font-medium">
                                {mentee!.full_name}
                              </div>
                              <div className="row-sub text-xs">
                                {mentor!.full_name}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </aside>

      <section className="p-8">
        {!selected ? (
          <div className="text-slate-500">Select a row to see details</div>
        ) : (
          <div className="space-y-6">
            <header>
              <div className="flex items-baseline justify-between">
                <h1 className="text-3xl font-bold">{selected.mentee!.full_name}</h1>
                {canEdit && (
                  <span className="text-xs text-slate-500">
                    {saving ? "Saving…" : "Auto-saved"}
                  </span>
                )}
              </div>
              <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
                <dt className="text-slate-500">Mentor</dt>
                <dd className="text-slate-900">{selected.mentor!.full_name}</dd>
                <dt className="text-slate-500">Day</dt>
                <dd className="text-slate-900">{selected.shift.day_number}</dd>
                <dt className="text-slate-500">Date</dt>
                <dd className="text-slate-900">
                  {formatDate(selected.shift.shift_date)}
                </dd>
                <dt className="text-slate-500">Product</dt>
                <dd className="text-slate-900">{selected.mentee!.property.name}</dd>
                {selected.mentee!.wave != null && (
                  <>
                    <dt className="text-slate-500">Wave</dt>
                    <dd className="text-slate-900">{selected.mentee!.wave}</dd>
                  </>
                )}
              </dl>
            </header>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Status
                </span>
                <StatusPill status={scorecard?.status ?? null} />
                {scorecard?.submitted_at && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    submitted {formatDate(scorecard.submitted_at.slice(0, 10))}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hasEditPermission && scorecard?.status === "draft" && (
                  <button
                    type="button"
                    onClick={submitScorecard}
                    disabled={submitting}
                    className="rounded bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? "Submitting…" : "Submit"}
                  </button>
                )}
                {hasEditPermission && isSubmitted && !editingAfterSubmit && (
                  <button
                    type="button"
                    onClick={() => setEditingAfterSubmit(true)}
                    className="rounded border border-amber-300 px-3 py-1 text-sm font-medium text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/30"
                  >
                    Edit
                  </button>
                )}
                {hasEditPermission && isSubmitted && editingAfterSubmit && (
                  <span className="rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-200">
                    Editing — admin will be notified
                  </span>
                )}
              </div>
            </div>
            {submitError && (
              <div className="rounded bg-red-50 p-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
                {submitError}
              </div>
            )}

            <div className="border-t pt-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {CRITERIA.map((info) => {
                  const c = criteriaByKey.get(info.key);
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
                            <div className="criterion-label flex items-center text-sm font-semibold">
                              {info.label}
                              <CriterionInfoTooltip info={info} />
                            </div>
                            <div className="criterion-sublabel text-[11px] leading-tight">
                              {info.sublabel}
                            </div>
                          </div>
                        </div>
                        <select
                          disabled={!canEdit}
                          value={c?.score ?? ""}
                          onChange={(e) =>
                            updateCriterion(info.key, {
                              score: e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          className="criterion-input rounded border bg-white px-2 py-1 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
                          title="Score"
                        >
                          <option value="">—</option>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        disabled={!canEdit}
                        value={c?.comment ?? ""}
                        onChange={(e) =>
                          updateCriterion(info.key, { comment: e.target.value })
                        }
                        placeholder={canEdit ? "Add a note…" : "—"}
                        className="criterion-input min-h-[80px] w-full rounded border bg-white px-2 py-1.5 text-xs leading-snug disabled:cursor-not-allowed disabled:bg-slate-100"
                      />
                    </div>
                  );
                })}
              </div>

            </div>

            <div className="mt-6 border-t pt-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Summary
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="criterion-tile flex flex-col rounded-lg border border-l-4 border-l-teal-500 bg-teal-50 p-3 dark:bg-teal-950/50">
                  <div className="mb-2 flex items-center gap-2">
                    <span className={THEMES.strengths.iconColor}>
                      {THEMES.strengths.icon}
                    </span>
                    <div className="criterion-label text-base font-bold">
                      Strengths
                    </div>
                  </div>
                  <textarea
                    disabled={!canEdit}
                    value={scorecard?.strengths ?? ""}
                    onChange={(e) => updateField("strengths", e.target.value)}
                    placeholder={
                      canEdit ? "What did the mentee do well? Be specific…" : "—"
                    }
                    className="criterion-input min-h-[120px] w-full rounded border bg-white px-3 py-2 text-sm leading-relaxed disabled:cursor-not-allowed disabled:bg-slate-100"
                  />
                </div>
                <div className="criterion-tile flex flex-col rounded-lg border border-l-4 border-l-rose-500 bg-rose-50 p-3 dark:bg-rose-950/50">
                  <div className="mb-2 flex items-center gap-2">
                    <span className={THEMES.areas_for_improvement.iconColor}>
                      {THEMES.areas_for_improvement.icon}
                    </span>
                    <div className="criterion-label text-base font-bold">
                      Areas for improvement
                    </div>
                  </div>
                  <textarea
                    disabled={!canEdit}
                    value={scorecard?.areas_for_improvement ?? ""}
                    onChange={(e) =>
                      updateField("areas_for_improvement", e.target.value)
                    }
                    placeholder={canEdit ? "What to work on next?" : "—"}
                    className="criterion-input min-h-[120px] w-full rounded border bg-white px-3 py-2 text-sm leading-relaxed disabled:cursor-not-allowed disabled:bg-slate-100"
                  />
                </div>
              </div>

              <AISummaryBlock
                shiftId={selectedShiftId}
                scorecard={scorecard}
                disabled={!canEdit && !scorecard}
              />
            </div>

            {topics.length > 0 && (
              <div className="border-t pt-5">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold">
                    Day {selected.shift.day_number} checklist
                  </h2>
                  <div className="flex items-center gap-3">
                    {canEdit && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setAllTopicResponses("covered")}
                          className="rounded bg-green-100 px-2 py-1 text-xs text-green-700 hover:bg-green-200"
                        >
                          ✓ Mark all covered
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllTopicResponses("not_covered")}
                          className="rounded bg-red-100 px-2 py-1 text-xs text-red-700 hover:bg-red-200"
                        >
                          ✗ Mark all not covered
                        </button>
                      </div>
                    )}
                    <div className="text-sm text-slate-500">
                      {
                        Object.values(topicResponses).filter(
                          (r) => r.status === "covered"
                        ).length
                      }{" "}
                      / {topics.length} covered
                    </div>
                  </div>
                </div>
                <ul className="space-y-1">
                  {topics
                    .slice()
                    .sort((a, b) => a.display_order - b.display_order)
                    .map((t) => {
                      const r = topicResponses[t.id];
                      const covered = r?.status === "covered";
                      const notCovered = r?.status === "not_covered";
                      return (
                        <li
                          key={t.id}
                          className="grid grid-cols-[max-content_1fr_max-content] items-start gap-3 border-b py-2"
                        >
                          <span className="w-6 text-right text-sm text-slate-400">
                            {t.display_order}
                          </span>
                          <span
                            className={`whitespace-pre-wrap text-sm ${
                              covered
                                ? "text-slate-900"
                                : notCovered
                                ? "text-slate-500 line-through"
                                : "text-slate-700"
                            }`}
                          >
                            {t.label}
                            {t.example && (
                              <span className="mt-0.5 block text-xs text-slate-500">
                                Example: <ExampleText text={t.example} />
                              </span>
                            )}
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={!canEdit}
                              onClick={() => upsertTopicResponse(t.id, "covered")}
                              className={`rounded px-2 py-1 text-xs ${
                                covered
                                  ? "bg-green-100 text-green-700"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              } disabled:cursor-not-allowed disabled:opacity-60`}
                            >
                              ✓ Covered
                            </button>
                            <button
                              type="button"
                              disabled={!canEdit}
                              onClick={() => upsertTopicResponse(t.id, "not_covered")}
                              className={`rounded px-2 py-1 text-xs ${
                                notCovered
                                  ? "bg-red-100 text-red-700"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              } disabled:cursor-not-allowed disabled:opacity-60`}
                            >
                              ✗ Not covered
                            </button>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
