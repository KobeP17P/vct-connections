import { Link } from "react-router-dom";
import { usePuzzleCatalog } from "./PuzzleCatalog";
import {
  catchUpWindowLabel,
  getOpenCatchUpPuzzles,
} from "../game/catchUp";
import { formatDisplayDate } from "../game/daily";

export function CatchUpPanel() {
  const { puzzles } = usePuzzleCatalog();
  const open = getOpenCatchUpPuzzles(puzzles);
  if (open.length === 0) return null;

  return (
    <section className="mx-auto mt-8 max-w-[390px]">
      <h2 className="font-display text-2xl tracking-wide text-comms-text">
        Catch-up week
      </h2>
      <p className="mt-1 font-body text-sm text-comms-muted">
        Missed days are open to everyone through {catchUpWindowLabel()}.
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {open.map((puzzle) => (
          <li key={puzzle.id}>
            <Link
              to={`/puzzle/${puzzle.id}`}
              className="flex items-center justify-between rounded-sm border border-comms-accent/50 bg-comms-tile px-4 py-3 transition hover:brightness-110"
            >
              <span className="font-display text-lg tracking-wide text-comms-text">
                {formatDisplayDate(puzzle.date)}
              </span>
              <span className="font-body text-xs font-semibold uppercase tracking-wide text-comms-accent">
                Playable
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
