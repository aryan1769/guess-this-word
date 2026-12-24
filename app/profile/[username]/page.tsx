
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type ProfileData = {
  profile: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
    createdAt: string;
    isPublic: boolean;
    friendsCount: number;
    relationship:
      | "self"
      | "friend"
      | "pending_sent"
      | "pending_received"
      | "none";
  };
  stats: {
    gamesPlayed: number;
    wins: number;
    losses: number;
    active: number;
    winRate: number;
    averageGuesses: number;
    dailyGames: number;
    dailyWins: number;
    practiceGames: number;
    practiceWins: number;
    currentStreak: number;
    bestStreak: number;
  };
};

function ProfileLoading() {
  return (
    <main className="flex min-h-[calc(100vh-76px)] items-center justify-center bg-[#090e19] px-5 text-white">
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#253044] border-t-[#55e84f]" />
        <p className="text-sm text-[#a9b1c0]">
          Loading player profile...
        </p>
      </div>
    </main>
  );
}

function PublicProfileContent() {
  const params = useParams<{ username: string }>();
  const username = params.username;

  const [data, setData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/profile/${encodeURIComponent(username)}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not load profile.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function performFriendAction(
    action: "send" | "accept" | "decline" | "remove"
  ) {
    if (!data) return;

    try {
      setBusy(true);
      setError("");
      setNotice("");

      const response = await fetch("/api/friends", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          targetId: data.profile.id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not update friendship.");
      }

      setNotice(result.message || "Friendship updated.");
      await loadProfile();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  async function updatePrivacy(isPublic: boolean) {
    try {
      setBusy(true);
      setError("");
      setNotice("");

      const response = await fetch(
        `/api/profile/${encodeURIComponent(username)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ isPublic }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not update privacy.");
      }

      setData((current) =>
        current
          ? {
              ...current,
              profile: {
                ...current.profile,
                isPublic: result.isPublic,
              },
            }
          : current
      );

      setNotice(
        isPublic
          ? "Your profile is now public."
          : "Your profile is now private."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
    });
  }

  if (loading) {
    return <ProfileLoading />;
  }

  if (error && !data) {
    return (
      <main className="flex min-h-[calc(100vh-76px)] items-center justify-center bg-[#090e19] px-5 text-white">
        <div className="max-w-md text-center">
          <div className="mb-4 text-5xl">👤</div>
          <h1 className="text-2xl font-black">Profile unavailable</h1>
          <p className="mt-3 text-sm text-[#a9b1c0]">{error}</p>
          <Link
            href="/friends"
            className="mt-6 inline-block rounded-xl bg-[#55e84f] px-5 py-3 text-sm font-bold text-[#090e19] transition hover:bg-[#82ff68]"
          >
            Find players
          </Link>
        </div>
      </main>
    );
  }

  if (!data) return null;

  const { profile, stats } = data;
  const isOwner = profile.relationship === "self";
  const displayName = profile.displayName || profile.username;

  const statCards = [
    {
      label: "Games played",
      value: stats.gamesPlayed,
      detail: `${stats.active} currently active`,
    },
    {
      label: "Total wins",
      value: stats.wins,
      detail: `${stats.losses} losses`,
    },
    {
      label: "Win rate",
      value: `${stats.winRate}%`,
      detail: "Completed games only",
    },
    {
      label: "Average guesses",
      value: stats.averageGuesses,
      detail: "Completed games",
    },
  ];

  return (
    <main className="min-h-[calc(100vh-76px)] bg-[#090e19] px-5 py-10 text-white sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="text-sm font-semibold text-[#55e84f] transition hover:text-[#82ff68]"
          >
            ← Back to GuessThisWord
          </Link>

          <Link
            href="/friends"
            className="rounded-xl border border-[#344456]/80 bg-[#111a29] px-4 py-2.5 text-xs font-semibold text-[#c4ccda] transition hover:border-[#55e84f]/40 hover:text-[#82ff68]"
          >
            Friends
          </Link>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-5 rounded-xl border border-[#55e84f]/20 bg-[#55e84f]/10 p-4 text-sm text-[#82ff68]">
            {notice}
          </div>
        )}

        <section className="relative overflow-hidden rounded-2xl border border-[#344456]/80 bg-[#111a29] shadow-xl shadow-black/20">
          <div className="h-1.5 bg-gradient-to-r from-[#168b35] via-[#55e84f] to-[#82ff68]" />

          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-[#55e84f]/10 blur-3xl" />

          <div className="relative p-6 sm:p-9">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#55e84f]/30 bg-[#55e84f]/10 text-4xl font-black text-[#82ff68]">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={`${profile.username}'s profile picture`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#55e84f]">
                  Player profile
                </p>

                <h1 className="mt-2 break-words text-3xl font-black tracking-tight sm:text-4xl">
                  {displayName}
                </h1>

                <p className="mt-1 text-sm font-medium text-[#a9b1c0]">
                  @{profile.username}
                </p>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#8993a5]">
                  <span>
                    <strong className="text-white">
                      {profile.friendsCount}
                    </strong>{" "}
                    friends
                  </span>
                  <span>
                    Joined {formatDate(profile.createdAt)}
                  </span>
                </div>
              </div>

              {!isOwner && (
                <div className="relative">
                  {profile.relationship === "friend" ? (
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Remove @${profile.username} from your friends?`
                          )
                        ) {
                          performFriendAction("remove");
                        }
                      }}
                      className="rounded-xl border border-[#55e84f]/20 bg-[#55e84f]/10 px-5 py-3 text-sm font-bold text-[#82ff68] transition hover:bg-[#55e84f]/15 disabled:opacity-50"
                    >
                      ✓ Friends
                    </button>
                  ) : profile.relationship === "pending_sent" ? (
                    <button
                      disabled={busy}
                      onClick={() => performFriendAction("remove")}
                      className="rounded-xl border border-[#344456] bg-[#172234] px-5 py-3 text-sm font-bold text-[#c4ccda] disabled:opacity-50"
                    >
                      Request sent · Cancel
                    </button>
                  ) : profile.relationship === "pending_received" ? (
                    <div className="flex gap-2">
                      <button
                        disabled={busy}
                        onClick={() => performFriendAction("accept")}
                        className="rounded-xl bg-[#55e84f] px-4 py-3 text-sm font-bold text-[#090e19] transition hover:bg-[#82ff68] disabled:opacity-50"
                      >
                        Accept
                      </button>

                      <button
                        disabled={busy}
                        onClick={() => performFriendAction("decline")}
                        className="rounded-xl border border-[#344456] bg-[#172234] px-4 py-3 text-sm font-bold text-[#c4ccda] transition hover:bg-[#202d40] disabled:opacity-50"
                      >
                        Decline
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() => performFriendAction("send")}
                      className="rounded-xl bg-[#55e84f] px-5 py-3 text-sm font-bold text-[#090e19] transition hover:bg-[#82ff68] disabled:opacity-50"
                    >
                      + Add friend
                    </button>
                  )}
                </div>
              )}
            </div>

            {isOwner && (
              <div className="relative mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                <div>
                  <p className="text-sm font-bold">Profile visibility</p>
                  <p className="mt-1 text-xs text-[#8993a5]">
                    {profile.isPublic
                      ? "Other players can view your profile."
                      : "Only you can view your profile."}
                  </p>
                </div>

                <button
                  disabled={busy}
                  onClick={() => updatePrivacy(!profile.isPublic)}
                  className={`rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 ${
                    profile.isPublic
                      ? "border border-[#55e84f]/20 bg-[#55e84f]/10 text-[#82ff68]"
                      : "border border-yellow-500/20 bg-yellow-500/10 text-yellow-300"
                  }`}
                >
                  {profile.isPublic
                    ? "🌐 Public · Make private"
                    : "🔒 Private · Make public"}
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#55e84f]">
              Performance
            </p>
            <h2 className="mt-2 text-2xl font-black">
              Game statistics
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#344456]/80 bg-[#111a29] p-5 transition hover:border-[#55e84f]/30"
              >
                <p className="text-xs font-medium text-[#8993a5]">
                  {item.label}
                </p>
                <p className="mt-3 text-3xl font-black text-white">
                  {item.value}
                </p>
                <p className="mt-2 text-xs text-[#8993a5]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#344456]/80 bg-[#111a29] p-6">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#55e84f]">
              Daily challenge
            </p>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <p className="text-3xl font-black">
                  {stats.dailyGames}
                </p>
                <p className="mt-1 text-xs text-[#8993a5]">
                  Games played
                </p>
              </div>

              <div>
                <p className="text-3xl font-black text-[#82ff68]">
                  {stats.dailyWins}
                </p>
                <p className="mt-1 text-xs text-[#8993a5]">
                  Wins
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#344456]/80 bg-[#111a29] p-6">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#55e84f]">
              Practice mode
            </p>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <p className="text-3xl font-black">
                  {stats.practiceGames}
                </p>
                <p className="mt-1 text-xs text-[#8993a5]">
                  Games played
                </p>
              </div>

              <div>
                <p className="text-3xl font-black text-[#82ff68]">
                  {stats.practiceWins}
                </p>
                <p className="mt-1 text-xs text-[#8993a5]">
                  Wins
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-[#344456]/80 bg-[#111a29] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#55e84f]">
            Daily consistency
          </p>

          <div className="mt-5 grid grid-cols-2 gap-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">🔥</span>
                <p className="text-3xl font-black">
                  {stats.currentStreak}
                </p>
              </div>
              <p className="mt-2 text-xs text-[#8993a5]">
                Current daily win streak
              </p>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">🏆</span>
                <p className="text-3xl font-black">
                  {stats.bestStreak}
                </p>
              </div>
              <p className="mt-2 text-xs text-[#8993a5]">
                Best daily win streak
              </p>
            </div>
          </div>
        </section>

        <footer className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-[#687386]">
          GUESS THIS WORD · One word. Six tries. Endless competition.
        </footer>
      </div>
    </main>
  );
}

export default function PublicProfilePage() {
  return (
    <Suspense fallback={<ProfileLoading />}>
      <PublicProfileContent />
    </Suspense>
  );
}
