import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";
import { MenteesBoardView } from "../views/MenteesBoardView";
import { MenteesCardsView } from "../views/MenteesCardsView";
import { MenteesDetailView } from "../views/MenteesDetailView";

type View = "cards" | "detail" | "board";

type CardData = {
  mentee: Mentee;
  shifts: Shift[];
  scorecards: Record<number, Scorecard | undefined>;
};

type MentorOption = { id: number; full_name: string };

export function MenteesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialView: View =
    searchParams.get("view") === "cards"
      ? "cards"
      : searchParams.get("view") === "board"
      ? "board"
      : "detail";
  const [view, setViewState] = useState<View>(initialView);
  const setView = (v: View) => {
    setViewState(v);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("view", v);
      return next;
    });
  };
  const [data, setData] = useState<CardData[] | null>(null);
  const [mentors, setMentors] = useState<MentorOption[]>([]);
  const [waveFilter, setWaveFilter] = useState<number | "all">("all");
  const [mentorFilter, setMentorFilter] = useState<number | "all">("all");

  useEffect(() => {
    (async () => {
      const mentees = await api<{ items: Mentee[] }>("/mentees");
      const allShifts = await api<{ items: Shift[] }>("/shifts");
      const users = await api<{
        items: { id: number; full_name: string; role: "mentor" | "admin" }[];
      }>("/users").catch(() => ({ items: [] }));
      setMentors(
        users.items
          .filter((u) => u.role === "mentor")
          .map((u) => ({ id: u.id, full_name: u.full_name }))
      );
      const cardData: CardData[] = await Promise.all(
        mentees.items.map(async (m) => {
          const shifts = allShifts.items.filter((s) => s.mentee_id === m.id);
          const scorecards: Record<number, Scorecard | undefined> = {};
          for (const s of shifts) {
            try {
              scorecards[s.id] = await api<Scorecard>(`/scorecards/by-shift/${s.id}`);
            } catch {
              scorecards[s.id] = undefined;
            }
          }
          return { mentee: m, shifts, scorecards };
        })
      );
      setData(cardData);
    })();
    // Refetch on every view change so edits made in Detail show up in Cards/Board.
  }, [view]);

  if (!data) return <div>Loading…</div>;

  const allWaves = Array.from(
    new Set(
      data
        .map((d) => d.mentee.wave)
        .filter((w): w is number => w != null)
    )
  ).sort((a, b) => a - b);

  const filtered = data
    .filter((d) => waveFilter === "all" || d.mentee.wave === waveFilter)
    .filter(
      (d) =>
        mentorFilter === "all" ||
        d.shifts.some((s) => s.mentor_id === mentorFilter)
    );
  const filteredMentees = filtered.map((d) => d.mentee);
  const cardsData =
    mentorFilter === "all"
      ? filtered
      : filtered.map((d) => ({
          ...d,
          shifts: d.shifts.filter((s) => s.mentor_id === mentorFilter),
        }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setView("cards")}
          className={`rounded border px-3 py-1 ${view === "cards" ? "bg-blue-600 text-white" : ""}`}
        >
          Cards
        </button>
        <button
          onClick={() => setView("detail")}
          className={`rounded border px-3 py-1 ${view === "detail" ? "bg-blue-600 text-white" : ""}`}
        >
          Detail
        </button>
        <button
          onClick={() => setView("board")}
          className={`rounded border px-3 py-1 ${view === "board" ? "bg-blue-600 text-white" : ""}`}
        >
          Board
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600">Wave:</label>
            <select
              value={waveFilter}
              onChange={(e) =>
                setWaveFilter(e.target.value === "all" ? "all" : Number(e.target.value))
              }
              className="rounded border px-2 py-1 text-sm"
            >
              <option value="all">All</option>
              {allWaves.map((w) => (
                <option key={w} value={w}>
                  Wave {w}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600">Mentor:</label>
            <select
              value={mentorFilter}
              onChange={(e) =>
                setMentorFilter(e.target.value === "all" ? "all" : Number(e.target.value))
              }
              className="rounded border px-2 py-1 text-sm"
            >
              <option value="all">All</option>
              {mentors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {view === "cards" && <MenteesCardsView data={cardsData} />}
      {view === "detail" && (
        <MenteesDetailView
          mentees={filteredMentees}
          mentorFilter={mentorFilter}
        />
      )}
      {view === "board" && (
        <MenteesBoardView
          mentees={filteredMentees}
          mentorFilter={mentorFilter}
        />
      )}
    </div>
  );
}
