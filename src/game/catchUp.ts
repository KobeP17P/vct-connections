import { formatDisplayDate, formatLocalDate } from "./daily";
import type { Puzzle } from "./types";

/** Last local calendar day missed dailies stay open to everyone. */
export const CATCH_UP_PLAY_UNTIL = "2026-12-25";

export function isCatchUpOpen(
  puzzle: Pick<Puzzle, "date" | "catchUp">,
  today: Date = new Date(),
): boolean {
  if (!puzzle.catchUp) return false;
  const todayKey = formatLocalDate(today);
  if (puzzle.date >= todayKey) return false;
  return todayKey <= CATCH_UP_PLAY_UNTIL;
}

export function getOpenCatchUpPuzzles(
  puzzles: Puzzle[],
  today: Date = new Date(),
): Puzzle[] {
  return puzzles
    .filter((puzzle) => isCatchUpOpen(puzzle, today))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

export function catchUpWindowLabel(): string {
  return formatDisplayDate(CATCH_UP_PLAY_UNTIL);
}
