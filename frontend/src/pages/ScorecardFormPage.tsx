import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useDebouncedCallback } from "../hooks/useDebouncedCallback";
import type { Scorecard } from "../types";

const CRITERIA: { key: string; label: string }[] = [
  { key: "tech_proficiency", label: "Tech Proficiency" },
  { key: "tone_cascades", label: "Tone & Cascades" },
  { key: "attention", label: "Attention" },
  { key: "learning_curve", label: "Learning Curve" },
  { key: "productivity_pace", label: "Productivity & Pace" },
  { key: "discipline_engagement", label: "Discipline & Engagement" },
];

type Topic = { id: number; label: string; day_number: number };
type TopicResponse = {
  id: number;
  topic_id: number;
  status: "covered" | "not_covered";
  reason: string | null;
};

export function ScorecardFormPage() {
  const { shiftId } = useParams<{ shiftId: string }>();
  const navigate = useNavigate();
  const [sc, setSc] = useState<Scorecard | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [responses, setResponses] = useState<Record<number, TopicResponse>>({});
  const [errors, setErrors] = useState<{ field: string; message: string }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await api<Scorecard>(`/scorecards/by-shift/${shiftId}`);
      setSc(s);
      const allShifts = await api<{ items: { id: number; day_number: number }[] }>(
        "/shifts"
      );
      const thisShift = allShifts.items.find((x) => x.id === Number(shiftId));
      if (thisShift) {
        const t = await api<{ items: Topic[] }>(
          `/topics?day_number=${thisShift.day_number}&active_only=true`
        );
        setTopics(t.items);
        const r = await api<{ items: TopicResponse[] }>(
          `/shifts/${shiftId}/topic-responses`
        );
        const map: Record<number, TopicResponse> = {};
        r.items.forEach((x) => (map[x.topic_id] = x));
        setResponses(map);
      }
    })();
  }, [shiftId]);

  const debouncedSave = useDebouncedCallback(async (patch: Partial<Scorecard>) => {
    setSaving(true);
    try {
      const updated = await api<Scorecard>(`/scorecards/by-shift/${shiftId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setSc(updated);
    } finally {
      setSaving(false);
    }
  }, 800);

  const updateField = (field: "strengths" | "areas_for_improvement", value: string) => {
    if (!sc) return;
    setSc({ ...sc, [field]: value });
    debouncedSave({ [field]: value } as Partial<Scorecard>);
  };

  const updateCriterion = (key: string, patch: { score?: number; comment?: string }) => {
    if (!sc) return;
    const updated = sc.criteria.map((c) =>
      c.criterion_key === key ? { ...c, ...patch } : c
    );
    setSc({ ...sc, criteria: updated });
    debouncedSave({
      criteria: [{ criterion_key: key, ...patch }],
    } as unknown as Partial<Scorecard>);
  };

  const upsertResponse = async (
    topicId: number,
    status: "covered" | "not_covered",
    reason?: string
  ) => {
    const r = await api<TopicResponse>(`/shifts/${shiftId}/topic-responses`, {
      method: "PUT",
      body: JSON.stringify({ topic_id: topicId, status, reason }),
    });
    setResponses({ ...responses, [topicId]: r });
  };

  const submit = async () => {
    setErrors([]);
    try {
      await api(`/scorecards/by-shift/${shiftId}/submit`, { method: "POST" });
      navigate(`/mentees`);
    } catch (e) {
      const detail = (e as { details?: { detail?: { errors?: { field: string; message: string }[] } } })
        .details?.detail;
      setErrors(detail?.errors ?? [{ field: "_", message: "Submission failed" }]);
    }
  };

  if (!sc) return <div>Loading…</div>;

  const isLocked = sc.status === "locked";

  return (
    <div className="max-w-3xl space-y-6 rounded-lg bg-white p-6 shadow">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Scorecard</h1>
        <div className="text-sm text-slate-500">
          {saving ? "Saving…" : `Status: ${sc.status}`}
        </div>
      </header>

      {isLocked && (
        <div className="rounded bg-amber-100 p-3 text-amber-800">
          This scorecard is locked.
        </div>
      )}

      <fieldset disabled={isLocked} className="space-y-4">
        {CRITERIA.map(({ key, label }) => {
          const c = sc.criteria.find((x) => x.criterion_key === key);
          return (
            <div key={key} className="border-t pt-3">
              <div className="mb-1 font-medium">{label}</div>
              <div className="flex items-center gap-2">
                <select
                  value={c?.score ?? ""}
                  onChange={(e) =>
                    updateCriterion(key, { score: Number(e.target.value) })
                  }
                  className="rounded border px-2 py-1"
                >
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <textarea
                  value={c?.comment ?? ""}
                  onChange={(e) => updateCriterion(key, { comment: e.target.value })}
                  className="min-h-[60px] flex-1 rounded border px-2 py-1"
                  placeholder="Comment (required)"
                />
              </div>
            </div>
          );
        })}

        <div className="border-t pt-3">
          <div className="mb-1 font-medium">Strengths</div>
          <textarea
            value={sc.strengths ?? ""}
            onChange={(e) => updateField("strengths", e.target.value)}
            className="min-h-[80px] w-full rounded border px-2 py-1"
          />
        </div>

        <div className="border-t pt-3">
          <div className="mb-1 font-medium">Areas for improvement</div>
          <textarea
            value={sc.areas_for_improvement ?? ""}
            onChange={(e) =>
              updateField("areas_for_improvement", e.target.value)
            }
            className="min-h-[80px] w-full rounded border px-2 py-1"
          />
        </div>

        <div className="border-t pt-3">
          <div className="mb-2 font-medium">Topics for this day</div>
          <div className="space-y-3">
            {topics.map((t) => {
              const r = responses[t.id];
              return (
                <div key={t.id} className="rounded border p-3">
                  <div className="font-medium">{t.label}</div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => upsertResponse(t.id, "covered")}
                      className={`rounded px-3 py-1 text-sm ${
                        r?.status === "covered" ? "bg-green-200" : "bg-slate-100"
                      }`}
                    >
                      Covered
                    </button>
                    <button
                      type="button"
                      onClick={() => upsertResponse(t.id, "not_covered")}
                      className={`rounded px-3 py-1 text-sm ${
                        r?.status === "not_covered" ? "bg-red-200" : "bg-slate-100"
                      }`}
                    >
                      Not covered
                    </button>
                  </div>
                  {r?.status === "not_covered" && (
                    <input
                      placeholder="Reason (optional)"
                      defaultValue={r.reason ?? ""}
                      onBlur={(e) =>
                        upsertResponse(t.id, "not_covered", e.target.value)
                      }
                      className="mt-2 w-full rounded border px-2 py-1 text-sm"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </fieldset>

      {errors.length > 0 && (
        <ul className="rounded bg-red-50 p-3 text-sm text-red-700">
          {errors.map((e, i) => (
            <li key={i}>
              {e.field}: {e.message}
            </li>
          ))}
        </ul>
      )}

      {sc.status === "draft" && (
        <button
          onClick={submit}
          className="rounded bg-blue-600 px-4 py-2 text-white"
        >
          Submit
        </button>
      )}
      {sc.status === "submitted" && sc.submitted_at && (
        <SubmittedBanner submittedAt={sc.submitted_at} />
      )}
    </div>
  );
}

function SubmittedBanner({ submittedAt }: { submittedAt: string }) {
  const submittedDate = new Date(submittedAt);
  const lockAt = new Date(submittedDate.getTime() + 24 * 3600_000);
  const hoursLeft = Math.max(0, Math.round((lockAt.getTime() - Date.now()) / 3600_000));
  return (
    <div className="rounded bg-blue-50 p-3 text-blue-800">
      Submitted. Editable until {lockAt.toLocaleString()} ({hoursLeft}h left).
    </div>
  );
}
