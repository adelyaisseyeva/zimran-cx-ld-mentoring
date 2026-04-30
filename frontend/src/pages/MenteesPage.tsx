import { useEffect, useState } from "react";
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

export function MenteesPage() {
  const [view, setView] = useState<View>("detail");
  const [data, setData] = useState<CardData[] | null>(null);

  useEffect(() => {
    (async () => {
      const mentees = await api<{ items: Mentee[] }>("/mentees");
      const allShifts = await api<{ items: Shift[] }>("/shifts");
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
  }, []);

  if (!data) return <div>Loading…</div>;

  return (
    <div>
      <div className="mb-4 flex gap-2">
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
      </div>
      {view === "cards" && <MenteesCardsView data={data} />}
      {view === "detail" && (
        <MenteesDetailView mentees={data.map((d) => d.mentee)} />
      )}
      {view === "board" && (
        <MenteesBoardView mentees={data.map((d) => d.mentee)} />
      )}
    </div>
  );
}
