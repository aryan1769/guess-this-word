
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type LeaderboardScope = "daily" | "weekly" | "all" | "friends";

type PlayerScore = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
  averageGuesses: number;
  score: number;
  rank: number;
};

type LeaderboardResponse = {
  scope: string;
  leaderboard: PlayerScore[];
  currentPlayerId: string | null;
  currentPlayerRank: number | null;
  message: string | null;
};

const TABS: {
  id: LeaderboardScope;
  label: string;
  description: string;
}[] = [
  {
    id: "daily",
    label: "Daily",
    description: "Today's daily puzzle",
  },
  {
    id: "weekly",
    label: "Weekly",
    description: "Last seven days",
  },
  {
    id: "all",
    label: "All-time",
    description: "Total wins across all modes",
  },
  {
    id: "friends",
    label: "Friends",
    description: "Your personal competition",
  },
];

export default function LeaderboardPage() {
  const [scope, setScope] = useState<LeaderboardScope>("daily");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/leaderboard?scope=${scope}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Could not load the leaderboard."
        );
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  function PlayerAvatar({ player }: { player: PlayerScore }) {
    const name = player.displayName || player.username;

    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#55e84f]/20 bg-[#172234] text-sm font-black text-[#55e84f]">
        {player.avatarUrl ? (
          <img
            src={player.avatarUrl}
            alt={`${name}'s avatar`}
            className="h-full w-full object-cover"
          />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </div>
    );
  }

  function rankStyle(rank: number) {
    if (rank === 1) return "text-yellow-400";
    if (rank === 2) return "text-gray-300";
    if (rank === 3) return "text-amber-600";
    return "text-[#8993a5]";
  }

  const currentPlayer = data?.leaderboard.find(
    (player) => player.id === data.currentPlayerId
  );

  return (
    <main className="min-h-screen bg-[#090e19] px-4 py-8 text-white sm:px-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-9">
          <Link
            href="/"
            className="mb-6 inline-block text-sm font-semibold text-[#55e84f] transition hover:text-white"
          >
            ← Back to home
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#55e84f]">
                Prove your skills
              </p>

              <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
                Leaderboards<span className="text-[#55e84f]">.</span>
              </h1>

              <p className="mt-3 text-sm text-[#a9b1c0]">
                Every guess counts. Every win matters.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#111a29] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#8993a5]">
                Your position
              </p>
              <p className="mt-1 text-2xl font-black text-[#55e84f]">
                {loading
                  ? "—"
                  : data?.currentPlayerRank
                    ? `#${data.currentPlayerRank}`
                    : "—"}
              </p>
            </div>
          </div>
        </header>

        <section className="mb-6 rounded-2xl border border-white/10 bg-[#111a29] p-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setScope(tab.id)}
                className={`rounded-xl px-3 py-4 text-left transition ${
                  scope === tab.id
                    ? "bg-[#55e84f] text-[#090e19]"
                    : "text-[#a9b1c0] hover:bg-white/5 hover:text-white"
                }`}
              >
                <p className="text-sm font-black">{tab.label}</p>
                <p
                  className={`mt-1 text-[10px] ${
                    scope === tab.id
                      ? "text-[#090e19]/60"
                      : "text-[#8993a5]"
                  }`}
                >
                  {tab.description}
                </p>
              </button>
            ))}
          </div>
        </section>

        {scope === "friends" && (
          <div className="mb-5 rounded-xl border border-[#55e84f]/15 bg-[#55e84f]/5 p-4 text-xs text-[#a9b1c0]">
            This ranking includes you and players who have accepted your
            friend requests.
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
            <button
              onClick={loadLeaderboard}
              className="ml-3 font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {currentPlayer && (
          <section className="mb-6 rounded-2xl border border-[#55e84f]/30 bg-[#111f1c] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <PlayerAvatar player={currentPlayer} />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#55e84f]">
                    Your ranking
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {currentPlayer.displayName ||
                      currentPlayer.username}
                  </p>
                  <p className="text-xs text-[#8993a5]">
                    @{currentPlayer.username}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-3xl font-black text-[#55e84f]">
                  #{currentPlayer.rank}
                </p>
                <p className="text-[10px] text-[#8993a5]">
                  {currentPlayer.wins} wins
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111a29]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-5">
            <div>
              <h2 className="text-lg font-black">
                {TABS.find((tab) => tab.id === scope)?.label} rankings
              </h2>
              <p className="mt-1 text-xs text-[#8993a5]">
                {TABS.find((tab) => tab.id === scope)?.description}
              </p>
            </div>

            <button
              onClick={loadLeaderboard}
              disabled={loading}
              className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-[#a9b1c0] transition hover:border-[#55e84f]/40 hover:bg-white/5 hover:text-white disabled:opacity-50"
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-[#253044] border-t-[#55e84f]" />
              <p className="text-sm text-[#8993a5]">
                Loading rankings...
              </p>
            </div>
          ) : !data || data.leaderboard.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mb-4 text-5xl">🏆</div>
              <h3 className="text-lg font-black">No rankings yet</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[#a9b1c0]">
                {data?.message ||
                  "Complete some games to appear on the leaderboard."}
              </p>

              {scope === "friends" && (
                <Link
                  href="/friends"
                  className="mt-5 inline-block rounded-xl bg-[#55e84f] px-5 py-3 text-sm font-bold text-[#090e19] transition hover:bg-[#82ff68]"
                >
                  Find friends
                </Link>
              )}
            </div>
          ) : (
            <div>
              <div className="hidden grid-cols-[60px_minmax(0,1fr)_90px_90px_90px] gap-3 border-b border-white/5 px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-[#8993a5] sm:grid">
                <span>Rank</span>
                <span>Player</span>
                <span className="text-right">Wins</span>
                <span className="text-right">Win rate</span>
                <span className="text-right">Avg. guesses</span>
              </div>

              {data.leaderboard.map((player) => {
                const isCurrentPlayer =
                  player.id === data.currentPlayerId;

                return (
                  <div
                    key={player.id}
                    className={`grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 border-b border-white/5 px-4 py-4 transition last:border-0 sm:grid-cols-[60px_minmax(0,1fr)_90px_90px_90px] sm:px-5 ${
                      isCurrentPlayer
                        ? "bg-[#55e84f]/5"
                        : "hover:bg-white/[0.02]"
                    }`}
                  >
                    <div
                      className={`text-center text-lg font-black ${rankStyle(
                        player.rank
                      )}`}
                    >
                      {player.rank <= 3
                        ? ["🥇", "🥈", "🥉"][player.rank - 1]
                        : `#${player.rank}`}
                    </div>

                    <Link
                      href={`/profile/${encodeURIComponent(
                        player.username
                      )}`}
                      className="flex min-w-0 items-center gap-3"
                    >
                      <PlayerAvatar player={player} />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white transition hover:text-[#55e84f]">
                          {player.displayName || player.username}
                          {isCurrentPlayer && (
                            <span className="ml-2 text-[9px] font-bold uppercase tracking-wider text-[#55e84f]">
                              You
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-[#8993a5]">
                          @{player.username}
                        </p>
                        <p className="mt-1 text-[10px] text-[#8993a5] sm:hidden">
                          {player.winRate}% win rate ·{" "}
                          {player.averageGuesses} avg guesses
                        </p>
                      </div>
                    </Link>

                    <div className="text-right">
                      <p className="text-sm font-black text-[#55e84f]">
                        {player.wins}
                      </p>
                      <p className="text-[9px] text-[#8993a5] sm:hidden">
                        wins
                      </p>
                    </div>

                    <div className="hidden text-right sm:block">
                      <p className="text-sm font-bold">
                        {player.winRate}%
                      </p>
                    </div>

                    <div className="hidden text-right sm:block">
                      <p className="text-sm font-bold">
                        {player.averageGuesses}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="mt-5 rounded-xl border border-white/5 bg-[#111a29]/60 p-4 text-xs leading-5 text-[#8993a5]">
          Rankings are calculated from completed games saved to your
          account. Only public profiles appear in public rankings.
          Practice games count toward all-time rankings.
        </div>

        <footer className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-[#687386]">
          GUESS THIS WORD · COMPETE. CLIMB. CONQUER.
        </footer>
      </div>
    </main>
  );
}
