import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth, useSession } from "@clerk/react";
import { usePlayableArchive } from "../components/PuzzleCatalog";
import { canOpenEditorUi } from "../auth/editor";
import { isClerkConfigured } from "../auth/clerk";
import { isCatchUpOpen } from "../game/catchUp";
import { formatDisplayDate, formatLocalDate } from "../game/daily";
import { RankLabel } from "../components/RankLabel";
import { commsRankFromResult } from "../game/ranks";
import {
  buildArchiveDays,
  fetchMyDailyRanks,
  missedEveryDaily,
  type ArchiveDayView,
  type DailyRankRow,
} from "../lib/leaderboard";
import { createClerkSupabaseClient, isSupabaseConfigured } from "../lib/supabase";

export function ArchivePage() {
  if (!isClerkConfigured()) {
    return <ArchiveList signedIn={false} userId={null} sessionToken={null} />;
  }
  return <ArchiveWithAuth />;
}

function ArchiveWithAuth() {
  const { isSignedIn, userId } = useAuth();
  const { session } = useSession();
  const sessionToken = useCallback(() => {
    if (!session) return Promise.resolve(null);
    return session.getToken();
  }, [session]);
  return (
    <ArchiveList
      signedIn={Boolean(isSignedIn)}
      userId={userId ?? null}
      sessionToken={session ? sessionToken : null}
    />
  );
}

function ArchiveList({
  signedIn,
  userId,
  sessionToken,
}: {
  signedIn: boolean;
  userId: string | null;
  sessionToken: (() => Promise<string | null>) | null;
}) {
  const archive = usePlayableArchive();
  const todayKey = formatLocalDate();
  const isEditor = canOpenEditorUi(userId);
  const [history, setHistory] = useState<DailyRankRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(signedIn && isSupabaseConfigured());

  const client = useMemo(() => {
    if (!isSupabaseConfigured() || !sessionToken) return null;
    return createClerkSupabaseClient(sessionToken);
  }, [sessionToken]);

  useEffect(() => {
    if (!signedIn || !client) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    void fetchMyDailyRanks(client).then((result) => {
      if (!active) return;
      setHistory(result.rows);
      setError(result.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [client, signedIn]);

  const days = useMemo(
    () => buildArchiveDays(archive, history),
    [archive, history],
  );
  const neverPlayed = signedIn && missedEveryDaily(days);
  const catchUpOpen = days.some((day) => isCatchUpOpen(day.puzzle));

  return (
    <div className="mx-auto max-w-[390px]">
      <header className="mb-6 text-center">
        <h1 className="font-display text-4xl tracking-wide text-comms-text">
          Archive
        </h1>
        <p className="mt-2 font-body text-sm text-comms-muted">
          {signedIn
            ? "The rank you earned each day since launch."
            : "Past dailies."}
        </p>
        <p className="mt-1 font-body text-sm text-comms-muted">
          {catchUpOpen
            ? "Missed days stay playable through December 25."
            : isEditor
              ? "As editor you can open any day and play it again."
              : "Past puzzles cannot be replayed."}
        </p>
        {!signedIn && isClerkConfigured() ? (
          <p className="mt-2 font-body text-sm text-comms-muted">
            Sign in with Google to see the rank you earned each day.
          </p>
        ) : null}
      </header>

      {loading ? (
        <p className="text-center font-body text-sm text-comms-muted">
          Loading archive...
        </p>
      ) : error ? (
        <p className="text-center font-body text-sm text-comms-accent" role="alert">
          {error}
        </p>
      ) : days.length === 0 ? (
        <p className="text-center font-body text-sm text-comms-muted">
          No puzzles available yet.
        </p>
      ) : (
        <>
          {neverPlayed ? (
            <p className="mb-4 rounded-sm bg-comms-accent/20 px-4 py-3 text-center font-body text-sm text-comms-text">
              You haven&apos;t played a VCT COMMS since the site started. Today&apos;s
              puzzle is on the home tab.
            </p>
          ) : null}

          <ul className="flex flex-col gap-2">
            {days.map((day) => {
              const isToday = day.puzzle.date === todayKey;
              const playableCatchUp = isCatchUpOpen(day.puzzle);
              return (
                <ArchiveDay
                  key={day.puzzle.id}
                  day={day}
                  isToday={isToday}
                  playableCatchUp={playableCatchUp}
                  canReplay={isEditor || isToday || playableCatchUp}
                  signedIn={signedIn}
                />
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function ArchiveDay({
  day,
  isToday,
  playableCatchUp,
  canReplay,
  signedIn,
}: {
  day: ArchiveDayView;
  isToday: boolean;
  playableCatchUp: boolean;
  canReplay: boolean;
  signedIn: boolean;
}) {
  const title = (
    <div>
      <p className="font-display text-lg tracking-wide text-comms-text">
        {formatDisplayDate(day.puzzle.date)}
        {isToday ? (
          <span className="ml-2 font-body text-xs font-semibold uppercase tracking-wide text-comms-accent">
            Today
          </span>
        ) : null}
        {playableCatchUp ? (
          <span className="ml-2 font-body text-xs font-semibold uppercase tracking-wide text-comms-accent">
            Playable
          </span>
        ) : null}
      </p>
    </div>
  );

  const rank = day.mine ? (
    <RankLabel
      rank={commsRankFromResult(
        day.mine.won,
        day.mine.mistakes,
        day.mine.radiant,
      )}
      className="text-xl"
    />
  ) : signedIn ? (
    <p className="font-body text-xs font-semibold uppercase tracking-wide text-comms-muted">
      You haven&apos;t played
    </p>
  ) : canReplay ? null : (
    <p className="font-body text-xs font-semibold uppercase tracking-wide text-comms-muted">
      Locked
    </p>
  );

  const body = (
    <div className="flex items-center justify-between gap-3">
      {title}
      <div className="shrink-0 text-right">{rank}</div>
    </div>
  );

  return (
    <li>
      {canReplay ? (
        <Link
          to={isToday ? "/" : `/puzzle/${day.puzzle.id}`}
          className={`block rounded-sm px-4 py-3 transition hover:brightness-110 ${
            playableCatchUp
              ? "border border-comms-accent/50 bg-comms-tile"
              : "bg-comms-tile"
          }`}
        >
          {body}
        </Link>
      ) : (
        <div className="rounded-sm bg-comms-tile px-4 py-3">{body}</div>
      )}
    </li>
  );
}
