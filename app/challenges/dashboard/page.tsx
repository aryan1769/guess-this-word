
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Player = {
  id: string;
  player: string;
  username: string | null;
  status: "active" | "won" | "lost";
  guessesUsed: number;
  startedAt: string;
  completedAt: string | null;
};

type Challenge = {
  id: string;
  title: string;
  description: string | null;
  createdAt: string;
  isActive: boolean;
  expiresAt: string | null;
  analytics: {
    attempts: number;
    wins: number;
    losses: number;
    active: number;
    winRate: number;
    averageGuesses: number;
  };
  players: Player[];
};

type DashboardData = {
  challenges: Challenge[];
  totals: {
    challenges: number;
    attempts: number;
    wins: number;
    losses: number;
    active: number;
    winRate: number;
    averageGuesses: number;
  };
};

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#152238] to-[#101827] p-5 shadow-[0_12px_30px_rgba(0,0,0,0.12)] transition duration-200 hover:-translate-y-0.5 hover:border-[#55e84f]/40">
      <div className="absolute left-0 top-0 h-full w-1 bg-[#55e84f]/70 opacity-60 transition group-hover:opacity-100" />
      <p className="text-sm text-[#a9b1c0]">{label}</p>
      <p className="mt-3 text-3xl font-bold tracking-tight text-white">
        {value}
      </p>
      <p className="mt-2 text-xs text-[#8993a5]">{detail}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: Player["status"] }) {
  const styles = {
    won: "border-[#55e84f]/25 bg-[#55e84f]/10 text-[#82ff68]",
    lost: "border-red-400/25 bg-red-400/10 text-red-300",
    active: "border-[#f2d51d]/25 bg-[#f2d51d]/10 text-[#f2d51d]",
  };

  const labels = {
    won: "Won",
    lost: "Lost",
    active: "Playing",
  };

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export default function ChallengeDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedChallenge, setExpandedChallenge] = useState<string | null>(
    null
  );

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/challenges/dashboard", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }

        throw new Error(result.error || "Unable to load dashboard.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString("en-CA", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  async function copyChallengeLink(id: string) {
    const url = `${window.location.origin}/challenges/${id}`;

    try {
      await navigator.clipboard.writeText(url);
      alert("Challenge link copied!");
    } catch {
      alert("Could not copy the link. Please copy it from your browser.");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-[calc(100vh-76px)] items-center justify-center bg-[#090e19] px-5 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#253044] border-t-[#55e84f]" />
          <p className="text-sm text-[#a9b1c0]">
            Loading your creator dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#090e19] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-gradient-to-br from-[#111d2e] to-[#0d1523] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.16)] sm:mb-10 sm:flex-row sm:items-center sm:p-8">
          <div>
            <Link
              href="/challenges"
              className="mb-4 inline-block text-sm font-semibold text-[#55e84f] transition hover:text-white"
            >
              ← Back to challenges
            </Link>

            <p className="inline-flex items-center gap-2 rounded-full border border-[#55e84f]/20 bg-[#55e84f]/[0.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#82ff68]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#55e84f] shadow-[0_0_10px_#55e84f]" />
              Creator centre
            </p>

            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              Challenge <span className="text-[#55e84f]">Dashboard</span>
            </h1>

            <p className="mt-2 text-sm text-[#a9b1c0]">
              Track your challenges and see how players perform.
            </p>
          </div>

          <Link
            href="/challenges"
            className="rounded-xl bg-[#55e84f] px-5 py-3 text-center text-sm font-bold text-[#090e19] transition hover:bg-[#82ff68]"
          >
            + Create challenge
          </Link>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
            <button
              onClick={loadDashboard}
              className="ml-3 font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {data && (
          <>
            <section className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Challenges created"
                value={data.totals.challenges}
                detail="Your total custom challenges"
              />

              <StatCard
                label="Attempts started"
                value={data.totals.attempts}
                detail="Players who started playing"
              />

              <StatCard
                label="Total wins"
                value={data.totals.wins}
                detail={`${data.totals.losses} unsuccessful attempts`}
              />

              <StatCard
                label="Overall win rate"
                value={`${data.totals.winRate}%`}
                detail="Wins divided by completed attempts"
              />
            </section>

            <section className="mb-10 grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Currently playing"
                value={data.totals.active}
                detail="Attempts not yet completed"
              />

              <StatCard
                label="Average guesses"
                value={data.totals.averageGuesses}
                detail="Across completed attempts"
              />
            </section>

            <section>
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold">Your challenges</h2>
                  <p className="mt-1 text-sm text-[#8993a5]">
                    Select a challenge to view its player results.
                  </p>
                </div>

                <button
                  onClick={loadDashboard}
                  className="shrink-0 rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-[#c4ccda] transition hover:border-[#55e84f]/50 hover:text-white"
                >
                  ↻ Refresh
                </button>
              </div>

              {data.challenges.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#111a29] px-6 py-14 text-center">
                  <div className="mb-4 text-4xl">🎯</div>
                  <h3 className="text-lg font-bold">
                    No challenges yet
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[#a9b1c0]">
                    Create your first custom word challenge and share it
                    with friends to start collecting results.
                  </p>
                  <Link
                    href="/challenges"
                    className="mt-6 inline-block rounded-xl bg-[#55e84f] px-5 py-3 text-sm font-bold text-[#090e19] transition hover:bg-[#82ff68]"
                  >
                    Create your first challenge
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.challenges.map((challenge) => {
                    const expanded =
                      expandedChallenge === challenge.id;

                    return (
                      <div
                        key={challenge.id}
                        className="overflow-hidden rounded-2xl border border-white/10 bg-[#111a29] transition hover:border-white/20"
                      >
                        <button
                          onClick={() =>
                            setExpandedChallenge(
                              expanded ? null : challenge.id
                            )
                          }
                          className="w-full p-5 text-left transition hover:bg-white/[0.02] sm:p-6"
                        >
                          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-3">
                                <h3 className="text-lg font-bold">
                                  {challenge.title}
                                </h3>

                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    challenge.isActive
                                      ? "bg-green-500/10 text-green-400"
                                      : "bg-gray-500/10 text-gray-400"
                                  }`}
                                >
                                  {challenge.isActive
                                    ? "Active"
                                    : "Inactive"}
                                </span>
                              </div>

                              <p className="mt-2 text-sm text-[#a9b1c0]">
                                {challenge.description ||
                                  "No description provided."}
                              </p>

                              <p className="mt-2 text-xs text-[#8993a5]">
                                Created {formatDate(challenge.createdAt)}
                              </p>
                            </div>

                            <div className="grid grid-cols-3 gap-5 text-center lg:min-w-[300px]">
                              <div>
                                <p className="text-xl font-bold">
                                  {challenge.analytics.attempts}
                                </p>
                                <p className="mt-1 text-xs text-[#8993a5]">
                                  Attempts
                                </p>
                              </div>

                              <div>
                                <p className="text-xl font-bold text-green-400">
                                  {challenge.analytics.wins}
                                </p>
                                <p className="mt-1 text-xs text-[#8993a5]">
                                  Wins
                                </p>
                              </div>

                              <div>
                                <p className="text-xl font-bold text-[#55e84f]">
                                  {challenge.analytics.winRate}%
                                </p>
                                <p className="mt-1 text-xs text-[#8993a5]">
                                  Win rate
                                </p>
                              </div>
                            </div>
                          </div>

                          <p className="mt-4 text-xs font-semibold text-[#55e84f]">
                            {expanded
                              ? "− Hide player results"
                              : "+ View player results"}
                          </p>
                        </button>

                        {expanded && (
                          <div className="border-t border-white/10 p-5 sm:p-6">
                            <div className="mb-5 flex flex-wrap gap-3">
                              <button
                                onClick={() =>
                                  copyChallengeLink(challenge.id)
                                }
                                className="rounded-lg bg-[#55e84f] px-4 py-2 text-xs font-bold text-[#090e19] transition hover:bg-[#82ff68]"
                              >
                                Copy challenge link
                              </button>

                              <Link
                                href={`/challenges/${challenge.id}`}
                                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-white transition hover:border-[#55e84f]/50 hover:bg-white/5"
                              >
                                Open challenge
                              </Link>
                            </div>

                            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                              <div className="rounded-xl border border-white/5 bg-[#090e19]/60 p-3">
                                <p className="text-lg font-bold">
                                  {challenge.analytics.wins}
                                </p>
                                <p className="text-xs text-[#8993a5]">Won</p>
                              </div>

                              <div className="rounded-xl border border-white/5 bg-[#090e19]/60 p-3">
                                <p className="text-lg font-bold">
                                  {challenge.analytics.losses}
                                </p>
                                <p className="text-xs text-[#8993a5]">Lost</p>
                              </div>

                              <div className="rounded-xl border border-white/5 bg-[#090e19]/60 p-3">
                                <p className="text-lg font-bold">
                                  {challenge.analytics.active}
                                </p>
                                <p className="text-xs text-[#8993a5]">
                                  Playing
                                </p>
                              </div>

                              <div className="rounded-xl border border-white/5 bg-[#090e19]/60 p-3">
                                <p className="text-lg font-bold">
                                  {challenge.analytics.averageGuesses}
                                </p>
                                <p className="text-xs text-[#8993a5]">
                                  Avg. guesses
                                </p>
                              </div>
                            </div>

                            <h4 className="mb-3 text-sm font-bold">
                              Individual player results
                            </h4>

                            {challenge.players.length === 0 ? (
                              <p className="rounded-xl bg-[#090e19]/60 p-5 text-center text-sm text-[#8993a5]">
                                Nobody has started this challenge yet.
                              </p>
                            ) : (
                              <div className="overflow-x-auto rounded-xl border border-white/10">
                                <table className="w-full min-w-[560px] text-left text-sm">
                                  <thead>
                                    <tr className="border-b border-white/10 bg-[#090e19]/60 text-xs uppercase tracking-wider text-[#8993a5]">
                                      <th className="px-3 py-3">Player</th>
                                      <th className="px-3 py-3">Result</th>
                                      <th className="px-3 py-3">Guesses</th>
                                      <th className="px-3 py-3">Started</th>
                                    </tr>
                                  </thead>

                                  <tbody>
                                    {challenge.players.map((player) => (
                                      <tr
                                        key={player.id}
                                        className="border-b border-white/5 last:border-0"
                                      >
                                        <td className="px-3 py-4 font-semibold">
                                          {player.player}
                                          {player.username && (
                                            <span className="mt-1 block text-xs font-normal text-[#8993a5]">
                                              @{player.username}
                                            </span>
                                          )}
                                        </td>

                                        <td className="px-3 py-4">
                                          <StatusBadge status={player.status} />
                                        </td>

                                        <td className="px-3 py-4 text-[#c4ccda]">
                                          {player.guessesUsed}/6
                                        </td>

                                        <td className="px-3 py-4 text-[#a9b1c0]">
                                          {formatDate(player.startedAt)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-[10px] font-semibold tracking-[0.2em] text-[#687386]">
          GUESS THIS WORD · CREATOR DASHBOARD
        </footer>
      </div>
    </main>
  );
}
