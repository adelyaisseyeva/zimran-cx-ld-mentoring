import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { useDebouncedCallback } from "../hooks/useDebouncedCallback";
import type { Mentee, Scorecard, Shift } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };
type Topic = { id: number; day_number: number; label: string; display_order: number; is_active: boolean };
type TopicResponse = {
  id: number;
  topic_id: number;
  status: "covered" | "not_covered";
  reason: string | null;
};

const CRITERIA: { key: string; label: string }[] = [
  { key: "tech_proficiency", label: "Tech" },
  { key: "tone_cascades", label: "Tone" },
  { key: "attention", label: "Attention" },
  { key: "learning_curve", label: "Learning Curve" },
  { key: "productivity_pace", label: "Productivity & Pace" },
  { key: "discipline_engagement", label: "Discipline & Engagement" },
];

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(m)}/${Number(d)}/${y}`;
}

export function MenteesDetailView({ mentees }: { mentees: Mentee[] }) {
  const { user } = useAuth();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [mentors, setMentors] = useState<AdminUser[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicResponses, setTopicResponses] = useState<Record<number, TopicResponse>>({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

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

  const canEdit =
    !!selected &&
    !!user &&
    scorecard?.status !== "locked" &&
    (user.role === "admin" ||
      (user.role === "mentor" && selected.shift.mentor_id === user.id));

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

  return (
    <div className="grid grid-cols-[280px_1fr] gap-0 overflow-hidden rounded-lg bg-white shadow">
      <aside className="border-r p-4">
        <input
          className="mb-3 w-full rounded border px-3 py-2 text-sm"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <ul className="space-y-1">
          {rows.map(({ shift, mentee, mentor }) => (
            <li key={shift.id}>
              <button
                type="button"
                onClick={() => setSelectedShiftId(shift.id)}
                className={`block w-full rounded px-3 py-2 text-left ${
                  shift.id === selectedShiftId
                    ? "bg-blue-50"
                    : "hover:bg-slate-50"
                }`}
              >
                <div className="font-medium">{mentee!.full_name}</div>
                <div className="text-xs text-slate-500">
                  {mentor!.full_name} · Day {shift.day_number}
                </div>
              </button>
            </li>
          ))}
          {rows.length === 0 && (
            <li className="px-3 py-2 text-sm text-slate-500">
              No shifts to show
            </li>
          )}
        </ul>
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
                <dt className="text-slate-500">Status</dt>
                <dd className="text-slate-900">{scorecard?.status ?? "not started"}</dd>
              </dl>
            </header>

            <div className="space-y-5 border-t pt-5">
              {CRITERIA.map(({ key, label }) => {
                const c = criteriaByKey.get(key);
                return (
                  <div
                    key={key}
                    className="grid grid-cols-[140px_1fr] items-start gap-4 rounded-lg border bg-slate-50 p-4"
                  >
                    <div>
                      <div className="mb-1 text-sm font-medium text-slate-700">
                        {label}
                      </div>
                      <div className="mb-1 text-xs text-slate-500">Score</div>
                      <select
                        disabled={!canEdit}
                        value={c?.score ?? ""}
                        onChange={(e) =>
                          updateCriterion(key, {
                            score: e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                        className="w-full rounded border bg-white px-2 py-1.5 disabled:cursor-not-allowed disabled:bg-slate-100"
                      >
                        <option value="">—</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="mb-1 text-xs text-slate-500">Note</div>
                      <textarea
                        disabled={!canEdit}
                        value={c?.comment ?? ""}
                        onChange={(e) =>
                          updateCriterion(key, { comment: e.target.value })
                        }
                        placeholder={canEdit ? "Add a note…" : "—"}
                        className="min-h-[64px] w-full rounded border bg-white px-2 py-1.5 disabled:cursor-not-allowed disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                );
              })}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border bg-slate-50 p-4">
                  <div className="mb-1 text-sm font-medium text-slate-700">
                    Strengths
                  </div>
                  <textarea
                    disabled={!canEdit}
                    value={scorecard?.strengths ?? ""}
                    onChange={(e) => updateField("strengths", e.target.value)}
                    placeholder={canEdit ? "What did they do well…" : "—"}
                    className="min-h-[100px] w-full rounded border bg-white px-2 py-1.5 disabled:cursor-not-allowed disabled:bg-slate-100"
                  />
                </div>
                <div className="rounded-lg border bg-slate-50 p-4">
                  <div className="mb-1 text-sm font-medium text-slate-700">
                    Areas for improvement
                  </div>
                  <textarea
                    disabled={!canEdit}
                    value={scorecard?.areas_for_improvement ?? ""}
                    onChange={(e) =>
                      updateField("areas_for_improvement", e.target.value)
                    }
                    placeholder={canEdit ? "What to work on…" : "—"}
                    className="min-h-[100px] w-full rounded border bg-white px-2 py-1.5 disabled:cursor-not-allowed disabled:bg-slate-100"
                  />
                </div>
              </div>
            </div>

            {topics.length > 0 && (
              <div className="border-t pt-5">
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-lg font-semibold">
                    Day {selected.shift.day_number} checklist
                  </h2>
                  <div className="text-sm text-slate-500">
                    {Object.values(topicResponses).filter((r) => r.status === "covered").length}{" "}
                    / {topics.length} covered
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
