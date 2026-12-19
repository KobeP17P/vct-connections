import { describe, expect, it } from "vitest";
import {
  CATCH_UP_PLAY_UNTIL,
  getOpenCatchUpPuzzles,
  isCatchUpOpen,
} from "./catchUp";
import type { Puzzle } from "./types";

const groups = [
  { category: "A", difficulty: 1 as const, words: ["a", "b", "c", "d"] as [string, string, string, string] },
  { category: "B", difficulty: 2 as const, words: ["e", "f", "g", "h"] as [string, string, string, string] },
  { category: "C", difficulty: 3 as const, words: ["i", "j", "k", "l"] as [string, string, string, string] },
  { category: "D", difficulty: 4 as const, words: ["m", "n", "o", "p"] as [string, string, string, string] },
] as Puzzle["groups"];

function puzzle(
  id: number,
  date: string,
  catchUp = false,
): Puzzle {
  return { id, date, groups, ...(catchUp ? { catchUp: true } : {}) };
}

describe("catch-up window", () => {
  const missed = puzzle(36, "2026-12-10", true);
  const todayDaily = puzzle(43, "2026-12-18");
  const later = puzzle(44, "2026-12-19");

  it("opens missed catch-up puzzles for everyone during the week", () => {
    expect(isCatchUpOpen(missed, new Date(2026, 11, 18))).toBe(true);
    expect(isCatchUpOpen(missed, new Date(2026, 11, 25))).toBe(true);
    expect(CATCH_UP_PLAY_UNTIL).toBe("2026-12-25");
  });

  it("closes catch-up puzzles after the window and ignores other dailies", () => {
    expect(isCatchUpOpen(missed, new Date(2026, 11, 26))).toBe(false);
    expect(isCatchUpOpen(todayDaily, new Date(2026, 11, 18))).toBe(false);
    expect(isCatchUpOpen(later, new Date(2026, 11, 18))).toBe(false);
    expect(isCatchUpOpen(puzzle(36, "2026-12-10"), new Date(2026, 11, 18))).toBe(
      false,
    );
  });

  it("lists open catch-up puzzles newest first", () => {
    const open = getOpenCatchUpPuzzles(
      [missed, puzzle(42, "2026-12-17", true), todayDaily, later],
      new Date(2026, 11, 18),
    );
    expect(open.map((item) => item.id)).toEqual([42, 36]);
  });
});
