
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url?: string | null;
};

type FriendEntry = {
  relationshipId: string;
  profile: Profile | null;
  createdAt: string;
};

type SearchResult = Profile & {
  relationship: {
    status: string;
    direction: "sent" | "received" | "friend";
  } | null;
};

type FriendsData = {
  friends: FriendEntry[];
  incoming: FriendEntry[];
  outgoing: FriendEntry[];
};

export default function FriendsPage() {
  const [data, setData] = useState<FriendsData>({
    friends: [],
    incoming: [],
    outgoing: [],
  });

  const [search, setSearch] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState<
    "friends" | "incoming" | "outgoing"
  >("friends");

  const loadFriends = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/friends", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }

        throw new Error(result.error || "Could not load friends.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  useEffect(() => {
    const term = search.trim().replace(/^@/, "");

    if (term.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setSearching(true);

        const response = await fetch(
          `/api/friends?search=${encodeURIComponent(term)}`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Search failed.");
        }

        if (!cancelled) {
          setResults(result.results ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Search failed."
          );
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  async function performAction(
    action: "send" | "accept" | "decline" | "remove",
    targetId: string
  ) {
    try {
      setBusyId(targetId);
      setError("");
      setNotice("");

      const response = await fetch("/api/friends", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          targetId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Action could not be completed.");
      }

      setNotice(result.message || "Updated successfully.");

      await loadFriends();

      if (search.trim().length >= 2) {
        const searchResponse = await fetch(
          `/api/friends?search=${encodeURIComponent(
            search.trim().replace(/^@/, "")
          )}`,
          { cache: "no-store" }
        );

        const searchResult = await searchResponse.json();

        if (searchResponse.ok) {
          setResults(searchResult.results ?? []);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setBusyId("");
    }
  }

  function PlayerAvatar({ profile }: { profile: Profile }) {
    const label =
      profile.display_name?.trim() || profile.username || "Player";

    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#55e84f]/20 bg-[#172234] text-sm font-black text-[#55e84f]">
        {profile.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={`${label}'s avatar`}
            className="h-full w-full object-cover"
          />
        ) : (
          label.charAt(0).toUpperCase()
        )}
      </div>
    );
  }

  function PlayerIdentity({ profile }: { profile: Profile }) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <PlayerAvatar profile={profile} />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">
            {profile.display_name || profile.username}
          </p>
          <p className="truncate text-xs text-[#8993a5]">
            @{profile.username}
          </p>
        </div>
      </div>
    );
  }

  function ActionButton({
    label,
    onClick,
    disabled = false,
    secondary = false,
  }: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    secondary?: boolean;
  }) {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={`rounded-lg px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          secondary
            ? "border border-white/10 bg-white/5 text-[#c4ccda] hover:bg-white/10"
            : "bg-[#55e84f] text-[#090e19] hover:bg-[#82ff68]"
        }`}
      >
        {label}
      </button>
    );
  }

  const visibleEntries =
    activeTab === "friends"
      ? data.friends
      : activeTab === "incoming"
        ? data.incoming
        : data.outgoing;

  return (
    <main className="min-h-screen bg-[#090e19] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10">
          <Link
            href="/"
            className="mb-5 inline-block text-sm font-semibold text-[#55e84f] transition hover:text-white"
          >
            ← Back to home
          </Link>

          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#55e84f]">
            Social gaming
          </p>

          <h1 className="mt-2 text-4xl font-black tracking-tight">
            Friends
          </h1>

          <p className="mt-2 text-sm text-[#a9b1c0]">
            Find players, build your circle, and compete together.
          </p>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
            <button
              onClick={() => setError("")}
              className="ml-3 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-5 rounded-xl border border-[#55e84f]/20 bg-[#55e84f]/10 p-4 text-sm text-[#82ff68]">
            {notice}
            <button
              onClick={() => setNotice("")}
              className="ml-3 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <section className="mb-8 rounded-2xl border border-white/10 bg-[#111a29] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-lg font-bold">Find players</h2>
            <p className="mt-1 text-xs text-[#8993a5]">
              Search using a player's username.
            </p>
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8993a5]">
              @
            </span>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search username..."
              className="w-full rounded-xl border border-white/10 bg-[#090e19] py-4 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-[#687386] focus:border-[#55e84f]/50"
            />
          </div>

          {search.trim().length >= 2 && (
            <div className="mt-4 space-y-3">
              {searching && (
                <p className="py-3 text-center text-xs text-[#8993a5]">
                  Searching players...
                </p>
              )}

              {!searching && results.length === 0 && (
                <p className="py-4 text-center text-sm text-[#8993a5]">
                  No players found.
                </p>
              )}

              {results.map((player) => {
                const relationship = player.relationship;
                const isBusy = busyId === player.id;

                return (
                  <div
                    key={player.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#090e19]/60 p-3"
                  >
                    <PlayerIdentity profile={player} />

                    {relationship?.direction === "friend" ? (
                      <span className="rounded-lg border border-green-500/20 bg-green-500/10 px-3 py-2 text-xs font-semibold text-green-400">
                        Friends
                      </span>
                    ) : relationship?.direction === "sent" &&
                      relationship.status === "pending" ? (
                      <span className="text-xs text-yellow-400">
                        Request sent
                      </span>
                    ) : relationship?.direction === "received" &&
                      relationship.status === "pending" ? (
                      <span className="text-xs text-yellow-400">
                        Request received
                      </span>
                    ) : (
                      <ActionButton
                        label={isBusy ? "Please wait..." : "Add friend"}
                        disabled={isBusy}
                        onClick={() =>
                          performAction("send", player.id)
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {search.trim().length === 1 && (
            <p className="mt-3 text-xs text-[#8993a5]">
              Enter at least two characters to search.
            </p>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111a29]">
          <div className="grid grid-cols-3 border-b border-white/10">
            <button
              onClick={() => setActiveTab("friends")}
              className={`px-2 py-4 text-xs font-bold transition sm:text-sm ${
                activeTab === "friends"
                  ? "border-b-2 border-[#55e84f] text-[#55e84f]"
                  : "text-[#8993a5] hover:text-white"
              }`}
            >
              Friends ({data.friends.length})
            </button>

            <button
              onClick={() => setActiveTab("incoming")}
              className={`px-2 py-4 text-xs font-bold transition sm:text-sm ${
                activeTab === "incoming"
                  ? "border-b-2 border-[#55e84f] text-[#55e84f]"
                  : "text-[#8993a5] hover:text-white"
              }`}
            >
              Requests ({data.incoming.length})
            </button>

            <button
              onClick={() => setActiveTab("outgoing")}
              className={`px-2 py-4 text-xs font-bold transition sm:text-sm ${
                activeTab === "outgoing"
                  ? "border-b-2 border-[#55e84f] text-[#55e84f]"
                  : "text-[#8993a5] hover:text-white"
              }`}
            >
              Sent ({data.outgoing.length})
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {loading ? (
              <div className="py-12 text-center text-sm text-[#8993a5]">
                Loading friends...
              </div>
            ) : visibleEntries.length === 0 ? (
              <div className="py-12 text-center">
                <div className="mb-3 text-4xl">
                  {activeTab === "friends"
                    ? "👥"
                    : activeTab === "incoming"
                      ? "📩"
                      : "📤"}
                </div>

                <h3 className="font-bold">
                  {activeTab === "friends"
                    ? "Your friend list is empty"
                    : activeTab === "incoming"
                      ? "No incoming requests"
                      : "No sent requests"}
                </h3>

                <p className="mt-2 text-xs text-[#8993a5]">
                  {activeTab === "friends"
                    ? "Search for players above to add your first friend."
                    : "There is nothing here right now."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleEntries.map((entry) => {
                  if (!entry.profile) {
                    return null;
                  }

                  const player = entry.profile;
                  const isBusy = busyId === player.id;

                  return (
                    <div
                      key={entry.relationshipId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#090e19]/60 p-3"
                    >
                      <PlayerIdentity profile={player} />

                      {activeTab === "incoming" ? (
                        <div className="flex gap-2">
                          <ActionButton
                            label={isBusy ? "Please wait..." : "Accept"}
                            disabled={isBusy}
                            onClick={() =>
                              performAction("accept", player.id)
                            }
                          />

                          <ActionButton
                            label="Decline"
                            secondary
                            disabled={isBusy}
                            onClick={() =>
                              performAction("decline", player.id)
                            }
                          />
                        </div>
                      ) : activeTab === "outgoing" ? (
                        <ActionButton
                          label={isBusy ? "Please wait..." : "Cancel"}
                          secondary
                          disabled={isBusy}
                          onClick={() =>
                            performAction("remove", player.id)
                          }
                        />
                      ) : (
                        <ActionButton
                          label={isBusy ? "Please wait..." : "Remove"}
                          secondary
                          disabled={isBusy}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Are you sure you want to remove ${player.username} from your friends?`
                              )
                            ) {
                              performAction("remove", player.id);
                            }
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <footer className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-[#687386]">
          GUESS THIS WORD · PLAY TOGETHER
        </footer>
      </div>
    </main>
  );
}
