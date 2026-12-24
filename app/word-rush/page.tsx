
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Player = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
};

type Match = {
  id: string;
  player1_id: string;
  player2_id: string;
  status: "pending" | "active" | "completed" | "declined";
  current_word_index: number;
  player1_score: number;
  player2_score: number;
  created_at: string;
  started_at: string | null;
  ends_at: string | null;
  completed_at: string | null;
};

type MatchData = {
  match: Match;
  profiles: Player[];
  currentWord: string | null;
  yourPlayerNumber: 1 | 2;
};

type Invitation = {
  id: string;
  player1_id: string;
  player2_id: string;
  status: string;
  created_at: string;
  inviter: Player | null;
};

type RecentMatch = {
  id: string;
  player1_id: string;
  player2_id: string;
  status: string;
  player1_score: number;
  player2_score: number;
  created_at: string;
  completed_at: string | null;
};

type LobbyData = {
  friends: Player[];
  invitations: Invitation[];
  recentMatches: RecentMatch[];
};

type LetterStatus = "correct" | "present" | "absent";

const KEYBOARD_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

function getFeedback(guess: string, answer: string): LetterStatus[] {
  const result: LetterStatus[] = Array(5).fill("absent");
  const remaining = answer.split("");

  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) {
      result[i] = "correct";
      remaining[i] = "";
    }
  }

  for (let i = 0; i < 5; i++) {
    if (result[i] === "correct") continue;
    const found = remaining.indexOf(guess[i]);

    if (found !== -1) {
      result[i] = "present";
      remaining[found] = "";
    }
  }

  return result;
}

function displayName(player: Player | null | undefined) {
  if (!player) return "Player";
  return player.display_name?.trim() || player.username;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getKeyboardStatus(
  guesses: string[],
  answer: string | null
): Record<string, LetterStatus> {
  const statuses: Record<string, LetterStatus> = {};
  if (!answer) return statuses;

  for (const guess of guesses) {
    const feedback = getFeedback(guess, answer);

    for (let i = 0; i < guess.length; i++) {
      const letter = guess[i];
      const next = feedback[i];
      const current = statuses[letter];

      if (
        next === "correct" ||
        (next === "present" && current !== "correct") ||
        (!current && next === "absent")
      ) {
        statuses[letter] = next;
      }
    }
  }

  return statuses;
}

export default function WordRushPage() {
  const supabase = useMemo(() => createClient(), []);
const [shakeRowIndex, setShakeRowIndex] = useState<number | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "error">("info");
  const [loading, setLoading] = useState(true);
  const [lobby, setLobby] = useState<LobbyData>({
    friends: [],
    invitations: [],
    recentMatches: [],
  });

  const [matchId, setMatchId] = useState<string | null>(null);
  const [outgoingMatchId, setOutgoingMatchId] = useState<string | null>(null);
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const matchRef = useRef<MatchData | null>(null);

  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const triggerWrongGuess = useCallback((rowIndex: number) => {
    setShakeRowIndex(rowIndex);
    window.setTimeout(() => {
      setShakeRowIndex((current) => (current === rowIndex ? null : current));
    }, 550);
  }, []);

  const [now, setNow] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(600);

  const updateMatch = useCallback((data: MatchData) => {
    const previous = matchRef.current;

    if (
      previous &&
      previous.match.id === data.match.id &&
      previous.match.current_word_index !== data.match.current_word_index
    ) {
      setGuesses([]);
      setCurrentGuess("");
      setShakeRowIndex(null);
      setMessageTone("info");
      setMessage("The shared word changed! Find the next word.");
    }

    matchRef.current = data;
    setMatchData(data);
  }, []);

  const loadLobby = useCallback(async () => {
    const response = await fetch("/api/word-rush", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not load WORD RUSH.");
    }

    setLobby(data);
  }, []);

  const loadMatch = useCallback(
    async (id: string) => {
      const response = await fetch(
        `/api/word-rush?matchId=${encodeURIComponent(id)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load this match.");
      }

      updateMatch(data);
      return data as MatchData;
    },
    [updateMatch]
  );

  useEffect(() => {
    setNow(Date.now());

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 500);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("match");

    if (id) {
      setMatchId(id);

      loadMatch(id)
        .catch((error) => setMessage(error.message))
        .finally(() => setLoading(false));
    } else {
      loadLobby()
        .catch((error) => setMessage(error.message))
        .finally(() => setLoading(false));
    }
  }, [loadLobby, loadMatch]);

  // Player A automatically enters when Player B accepts the invitation.
  useEffect(() => {
    if (!outgoingMatchId || matchId) return;

    let cancelled = false;
    let checking = false;

    const checkInvitation = async () => {
      if (cancelled || checking) return;
      checking = true;

      try {
        const response = await fetch(
          `/api/word-rush?matchId=${encodeURIComponent(outgoingMatchId)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || cancelled) return;

        const status = data.match?.status;

        if (status === "active") {
          setOutgoingMatchId(null);
          setMessage("Your friend accepted! The race is starting.");
          await openMatch(outgoingMatchId);
        } else if (status === "declined") {
          setOutgoingMatchId(null);
          setMessage("Your friend declined the invitation.");
          await loadLobby();
        }
      } catch {
        // Keep checking. A temporary network issue should not cancel the invitation.
      } finally {
        checking = false;
      }
    };

    void checkInvitation();

    const interval = window.setInterval(() => {
      void checkInvitation();
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [outgoingMatchId, matchId, loadLobby]);

  useEffect(() => {
    if (!matchId) return;

    const channel = supabase
      .channel(`word-rush-match-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "word_rush_matches",
          filter: `id=eq.${matchId}`,
        },
        () => {
          loadMatch(matchId).catch((error) => setMessage(error.message));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId, supabase, loadMatch]);

  useEffect(() => {
    if (!matchId) return;

    const interval = window.setInterval(() => {
      loadMatch(matchId).catch(() => {});
    }, 2000);

    return () => window.clearInterval(interval);
  }, [matchId, loadMatch]);

  useEffect(() => {
    if (matchId) return;

    const channel = supabase
      .channel("word-rush-lobby")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "word_rush_matches",
        },
        () => {
          loadLobby().catch(() => {});
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId, supabase, loadLobby]);

  useEffect(() => {
    if (matchId) return;

    const interval = window.setInterval(() => {
      loadLobby().catch(() => {});
    }, 4000);

    return () => window.clearInterval(interval);
  }, [matchId, loadLobby]);

  useEffect(() => {
    if (!matchData?.match.ends_at || now === 0) return;

    const remaining = Math.max(
      0,
      Math.ceil(
        (new Date(matchData.match.ends_at).getTime() - now) / 1000
      )
    );

    setSecondsLeft(remaining);
  }, [matchData, now]);

  const openMatch = useCallback(
    async (id: string) => {
      setLoading(true);
      setMessage("");
      setGuesses([]);
      setCurrentGuess("");
      setShakeRowIndex(null);
      setMessageTone("info");
      matchRef.current = null;
      setMatchData(null);
      setMatchId(id);
      setOutgoingMatchId(null);

      window.history.pushState({}, "", `/word-rush?match=${id}`);

      try {
        await loadMatch(id);
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "Could not open match."
        );
      } finally {
        setLoading(false);
      }
    },
    [loadMatch]
  );

  async function inviteFriend(opponentId: string) {
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/word-rush", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "invite",
          opponentId,
        }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      // Keep the exact match ID so the inviter can detect acceptance.
      setOutgoingMatchId(data.matchId);
      setMessage("Invitation sent! We'll take you into the game automatically when your friend accepts.");
      await loadLobby();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not send invitation."
      );
    } finally {
      setBusy(false);
    }
  }

  async function respondToInvitation(
    invitationId: string,
    action: "accept" | "decline"
  ) {
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/word-rush", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          matchId: invitationId,
        }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      if (action === "accept") {
        await openMatch(data.matchId);
      } else {
        setMessage("Invitation declined.");
        await loadLobby();
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not respond."
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitGuess() {
    if (!matchData || !matchId || busy) return;
    if (matchData.match.status !== "active") return;

    if (secondsLeft <= 0) {
      setMessage("Time is up!");
      return;
    }

    const guess = currentGuess.trim().toUpperCase();

    if (!/^[A-Z]{5}$/.test(guess)) {
      setMessage("Enter all five letters before submitting.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/word-rush", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "guess",
          matchId,
          wordIndex: matchData.match.current_word_index,
          guess,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 400) {
          triggerWrongGuess(guesses.length);
          setMessageTone("error");
          setMessage(
            data.error?.toLowerCase().includes("dictionary")
              ? "WORD NOT FOUND — Try a valid five-letter word."
              : data.error || "Invalid guess. Try again."
          );
          return;
        }

        throw new Error(data.error || "Could not submit your guess.");
      }

      if (data.latest) {
        const latest = data.latest as MatchData;

        if (
          latest.match.current_word_index !==
          matchData.match.current_word_index
        ) {
          setGuesses([]);
          setCurrentGuess("");
          setMessage(
            data.correct
              ? "Correct! You scored a point!"
              : "The word changed. Keep going!"
          );
        } else if (!data.correct) {
          triggerWrongGuess(guesses.length);
          setGuesses((previous) => [...previous, guess]);
          setCurrentGuess("");
          setMessageTone("error");
          setMessage("NOT QUITE — Try again!");
        }

        updateMatch(latest);
      } else if (data.correct === false) {
        triggerWrongGuess(guesses.length);
        setGuesses((previous) => [...previous, guess]);
        setCurrentGuess("");
        setMessageTone("error");
        setMessage("NOT QUITE — Try again!");
      } else {
        await loadMatch(matchId);
        setMessage(data.message || "Match updated.");
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  function addLetter(letter: string) {
    if (busy || !matchData || matchData.match.status !== "active") return;
    if (secondsLeft <= 0 || guesses.length >= 6) return;

    setCurrentGuess((previous) =>
      previous.length < 5 ? previous + letter : previous
    );
    setMessage("");
    setMessageTone("info");
  }

  function deleteLetter() {
    if (busy) return;

    setCurrentGuess((previous) => previous.slice(0, -1));
    setMessage("");
    setMessageTone("info");
  }

  function handleKeyPress(key: string) {
    if (busy) return;

    if (key === "ENTER") {
      if (currentGuess.length === 5) {
        void submitGuess();
      } else {
        setMessage("You need five letters to submit.");
      }
      return;
    }

    if (key === "BACKSPACE") {
      deleteLetter();
      return;
    }

    if (/^[A-Z]$/.test(key)) {
      addLetter(key);
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!matchData || matchData.match.status !== "active") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === "Enter") {
        event.preventDefault();
        handleKeyPress("ENTER");
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleKeyPress("BACKSPACE");
      } else if (/^[a-zA-Z]$/.test(event.key)) {
        event.preventDefault();
        handleKeyPress(event.key.toUpperCase());
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function leaveMatch() {
    matchRef.current = null;
    setMatchId(null);
    setOutgoingMatchId(null);
    setMatchData(null);
    setGuesses([]);
    setCurrentGuess("");
    setMessage("");

    window.history.pushState({}, "", "/word-rush");

    setLoading(true);

    loadLobby()
      .catch((error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }

  const currentPlayerId =
    matchData?.yourPlayerNumber === 1
      ? matchData.match.player1_id
      : matchData?.match.player2_id;

  const opponentId =
    matchData?.yourPlayerNumber === 1
      ? matchData.match.player2_id
      : matchData?.match.player1_id;

  const currentPlayer = matchData?.profiles.find(
    (player) => player.id === currentPlayerId
  );

  const opponent = matchData?.profiles.find(
    (player) => player.id === opponentId
  );

  const yourScore = matchData
    ? matchData.yourPlayerNumber === 1
      ? matchData.match.player1_score
      : matchData.match.player2_score
    : 0;

  const opponentScore = matchData
    ? matchData.yourPlayerNumber === 1
      ? matchData.match.player2_score
      : matchData.match.player1_score
    : 0;

  const gameFinished =
    matchData?.match.status === "completed" ||
    (matchData?.match.status === "active" && secondsLeft <= 0);

  const winnerText = !gameFinished
    ? ""
    : yourScore > opponentScore
      ? "YOU WIN!"
      : yourScore < opponentScore
        ? "YOU LOST"
        : "IT'S A TIE!";

  const keyboardStatuses = useMemo(
    () => getKeyboardStatus(guesses, matchData?.currentWord ?? null),
    [guesses, matchData?.currentWord]
  );

  if (loading) {
    return (
      <main className="flex min-h-[calc(100vh-76px)] items-center justify-center bg-[#090e19] px-4 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#243247] border-t-[#55e84f]" />
          <p className="text-sm text-[#a9b1c0]">Loading WORD RUSH...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-76px)] bg-[#090e19] px-4 py-8 text-[#f7f8fb] sm:px-6">
      <style>{`
      @keyframes wrongGuessShake {
  0%, 100% { transform: translateX(0); }
  15%, 45%, 75% { transform: translateX(-7px); }
  30%, 60%, 90% { transform: translateX(7px); }
}

.wrong-guess-shake {
  animation: wrongGuessShake 450ms ease-in-out;
}

@media (prefers-reduced-motion: reduce) {
  .wrong-guess-shake {
    animation: none;
  }
}
        @keyframes wordFlip {
          0% {
            transform: perspective(1100px) rotateY(0deg);
            opacity: 1;
          }
          45% {
            transform: perspective(1100px) rotateY(90deg);
            opacity: 0.25;
          }
          55% {
            transform: perspective(1100px) rotateY(90deg);
            opacity: 0.25;
          }
          100% {
            transform: perspective(1100px) rotateY(180deg) scaleX(-1);
            opacity: 1;
          }
        }
        .word-flip {
          animation: wordFlip 700ms ease-in-out;
          transform-style: preserve-3d;
          backface-visibility: visible;
        }
        @media (prefers-reduced-motion: reduce) {
          .word-flip {
            animation: none;
          }
        }
      `}</style>

      <div className="mx-auto max-w-5xl">
        <section className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#55e84f]/20 bg-[#55e84f]/10 px-4 py-2 text-xs font-bold tracking-[0.2em] text-[#82ff68]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#55e84f]" />
            REAL-TIME MULTIPLAYER
          </div>

          <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
            WORD <span className="text-[#55e84f]">RUSH</span>
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#a9b1c0] sm:text-base">
            Ten shared words. Ten minutes. Solve as many as you can before your opponent does.
          </p>
        </section>

        {message && (
          <div
            role={messageTone === "error" ? "alert" : "status"}
            className={`mb-6 rounded-xl border px-4 py-3 text-center text-sm font-semibold ${
              messageTone === "error"
                ? "border-red-400/30 bg-red-500/10 text-red-200"
                : "border-[#55e84f]/20 bg-[#55e84f]/10 text-[#caffc3]"
            }`}
          >
            {message}
          </div>
        )}

        {!matchData && (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-3xl border border-[#afc2d9]/15 bg-[#101927] p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-[0.2em] text-[#55e84f]">
                    CHALLENGE
                  </p>
                  <h2 className="mt-1 text-2xl font-bold">Your friends</h2>
                </div>
                <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-[#a9b1c0]">
                  {lobby.friends.length} friends
                </span>
              </div>

              {lobby.friends.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
                  <p className="text-[#dce2ec]">No friends available yet.</p>
                  <p className="mt-2 text-sm text-[#8995a7]">
                    Add friends first, then challenge them to WORD RUSH.
                  </p>
                  <a
                    href="/friends"
                    className="mt-4 inline-block rounded-xl bg-[#55e84f] px-5 py-3 text-sm font-bold text-[#07100a] transition hover:bg-[#82ff68]"
                  >
                    Find friends
                  </a>
                </div>
              ) : (
                <div className="space-y-3">
                  {lobby.friends.map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1c3427] font-bold text-[#82ff68]">
                          {displayName(friend).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {displayName(friend)}
                          </p>
                          <p className="truncate text-xs text-[#8995a7]">
                            @{friend.username}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => inviteFriend(friend.id)}
                        disabled={busy || !!outgoingMatchId}
                        className="shrink-0 rounded-xl bg-[#55e84f] px-4 py-2 text-xs font-black text-[#07100a] transition hover:bg-[#82ff68] disabled:opacity-50"
                      >
                        {outgoingMatchId ? "SENT" : "INVITE"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {outgoingMatchId && (
                <div className="mt-4 rounded-xl border border-[#55e84f]/20 bg-[#55e84f]/5 p-4 text-sm text-[#caffc3]">
                  <div className="flex items-center gap-2 font-semibold">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#55e84f]" />
                    Waiting for your friend to accept
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#a9b1c0]">
                    This page is checking automatically. You will enter the match as soon as they accept.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOutgoingMatchId(null);
                      setMessage("Invitation monitoring stopped. The invitation itself has not been cancelled.");
                    }}
                    className="mt-3 text-xs text-[#a9b1c0] underline underline-offset-4 hover:text-white"
                  >
                    Stop waiting here
                  </button>
                </div>
              )}
            </section>

            <section className="space-y-6">
              <div className="rounded-3xl border border-[#afc2d9]/15 bg-[#101927] p-5 sm:p-7">
                <p className="text-xs font-bold tracking-[0.2em] text-[#55e84f]">
                  INCOMING
                </p>
                <h2 className="mb-5 mt-1 text-2xl font-bold">
                  Match invitations
                </h2>

                {lobby.invitations.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-[#8995a7]">
                    No invitations right now. New invitations appear automatically.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {lobby.invitations.map((invitation) => (
                      <div
                        key={invitation.id}
                        className="rounded-2xl border border-[#55e84f]/20 bg-[#55e84f]/5 p-4"
                      >
                        <p className="font-semibold">
                          {displayName(invitation.inviter)}
                        </p>
                        <p className="mt-1 text-xs text-[#a9b1c0]">
                          challenged you to a 10-minute race.
                        </p>
                        <div className="mt-4 flex gap-2">
                          <button
                            onClick={() =>
                              respondToInvitation(invitation.id, "accept")
                            }
                            disabled={busy}
                            className="flex-1 rounded-xl bg-[#55e84f] px-3 py-2 text-sm font-bold text-[#07100a] transition hover:bg-[#82ff68] disabled:opacity-50"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() =>
                              respondToInvitation(invitation.id, "decline")
                            }
                            disabled={busy}
                            className="flex-1 rounded-xl border border-white/10 px-3 py-2 text-sm text-[#c3ccda] transition hover:border-white/30 disabled:opacity-50"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#afc2d9]/15 bg-[#101927] p-5 sm:p-7">
                <p className="text-xs font-bold tracking-[0.2em] text-[#8995a7]">
                  HOW TO PLAY
                </p>
                <div className="mt-4 space-y-3 text-sm text-[#c3ccda]">
                  <p>01. Both players get the same five-letter word.</p>
                  <p>02. You have six guesses to solve each word.</p>
                  <p>03. The first correct answer advances both players.</p>
                  <p>04. Solve the most words in ten minutes to win.</p>
                </div>
              </div>
            </section>

            {lobby.recentMatches.length > 0 && (
              <section className="rounded-3xl border border-[#afc2d9]/15 bg-[#101927] p-5 sm:p-7 md:col-span-2">
                <h2 className="mb-4 text-xl font-bold">Recent matches</h2>
                <div className="space-y-2">
                  {lobby.recentMatches.map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-4 py-3 text-sm"
                    >
                      <span className="text-[#a9b1c0]">
                        {new Date(match.created_at).toLocaleDateString()}
                      </span>
                      <span className="font-bold">
                        {match.player1_score} – {match.player2_score}
                      </span>
                      <span className="text-xs uppercase tracking-wider text-[#8995a7]">
                        {match.status}
                      </span>
                      <button
                        onClick={() => openMatch(match.id)}
                        className="rounded-lg border border-white/10 px-3 py-2 text-xs text-[#c3ccda] transition hover:border-[#55e84f]/50 hover:text-white"
                      >
                        Open match
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {matchData && (
          <div className="mx-auto max-w-3xl">
            <div className="mb-5 flex items-center justify-between">
              <button
                onClick={leaveMatch}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-[#a9b1c0] transition hover:border-[#55e84f]/40 hover:text-white"
              >
                ← Back to lobby
              </button>
              <span className="text-xs font-bold tracking-[0.2em] text-[#8995a7]">
                MATCH {matchData.match.id.slice(0, 8).toUpperCase()}
              </span>
            </div>

            {matchData.match.status === "pending" && (
              <div className="rounded-3xl border border-[#afc2d9]/15 bg-[#101927] p-8 text-center">
                <h2 className="text-2xl font-bold">Waiting for the match</h2>
                <p className="mt-3 text-sm text-[#a9b1c0]">
                  The invitation has not been accepted yet.
                </p>
              </div>
            )}

            {matchData.match.status === "active" && !gameFinished && (
              <>
                <div className="mb-5 grid grid-cols-3 items-center gap-2 rounded-3xl border border-[#afc2d9]/15 bg-[#101927] p-4 sm:p-6">
                  <div className="text-center">
                    <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#1c3427] text-lg font-black text-[#82ff68]">
                      {displayName(currentPlayer).charAt(0).toUpperCase()}
                    </div>
                    <p className="truncate text-xs font-semibold sm:text-sm">
                      {displayName(currentPlayer)}
                    </p>
                    <p className="mt-1 text-3xl font-black text-[#55e84f]">
                      {yourScore}
                    </p>
                    <p className="text-[10px] tracking-widest text-[#8995a7]">
                      YOU
                    </p>
                  </div>

                  <div className="text-center">
                    <p className="text-[10px] font-bold tracking-[0.2em] text-[#8995a7]">
                      TIME LEFT
                    </p>
                    <p
                      className={`my-1 text-3xl font-black tabular-nums sm:text-4xl ${
                        secondsLeft <= 60 ? "text-red-400" : "text-white"
                      }`}
                    >
                      {formatTime(secondsLeft)}
                    </p>
                    <p className="text-[10px] tracking-widest text-[#8995a7]">
                      WORD {Math.min(matchData.match.current_word_index + 1, 10)} / 10
                    </p>
                  </div>

                  <div className="text-center">
                    <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#202c3e] text-lg font-black text-blue-200">
                      {displayName(opponent).charAt(0).toUpperCase()}
                    </div>
                    <p className="truncate text-xs font-semibold sm:text-sm">
                      {displayName(opponent)}
                    </p>
                    <p className="mt-1 text-3xl font-black text-blue-200">
                      {opponentScore}
                    </p>
                    <p className="text-[10px] tracking-widest text-[#8995a7]">
                      OPPONENT
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl border border-[#afc2d9]/15 bg-[#101927] px-3 py-6 sm:px-8 sm:py-8">
                  <div className="mb-5 text-center">
                    <p className="text-xs font-bold tracking-[0.2em] text-[#55e84f]">
                      WORD RUSH
                    </p>
                    <h2 className="mt-2 text-xl font-black sm:text-2xl">
                      Guess the five-letter word
                    </h2>
                    <p className="mt-2 text-xs text-[#8995a7]">
                      First to solve it advances both players.
                    </p>
                  </div>

                  <div
                    key={matchData.match.current_word_index}
                    className="word-flip"
                  >
                    <div className="mx-auto mb-6 grid w-full max-w-[310px] gap-2.5">
                      {Array.from({ length: 6 }).map((_, rowIndex) => {
                        const submittedGuess = guesses[rowIndex];
                        const isCurrentRow = rowIndex === guesses.length;
                        const rowGuess =
                          submittedGuess ??
                          (isCurrentRow ? currentGuess : "");

                        const feedback =
                          submittedGuess && matchData.currentWord
                            ? getFeedback(
                                submittedGuess,
                                matchData.currentWord
                              )
                            : [];

                        return (
                          <div
                            key={rowIndex}
                            className={`grid grid-cols-5 gap-2 ${
                              shakeRowIndex === rowIndex ? "wrong-guess-shake" : ""
                            }`}
                          >
                            {Array.from({ length: 5 }).map((__, colIndex) => {
                              const letter = rowGuess[colIndex] ?? "";
                              const status = feedback[colIndex];

                              let tileClass =
                                "border-[#344257] bg-[#172234] text-white";

                              if (status === "correct") {
                                tileClass =
                                  "border-[#55e84f] bg-[#55e84f] text-[#07100a]";
                              } else if (status === "present") {
                                tileClass =
                                  "border-[#d7ad37] bg-[#d7ad37] text-[#111827]";
                              } else if (status === "absent") {
                                tileClass =
                                  "border-[#344257] bg-[#344257] text-white";
                              } else if (letter) {
                                tileClass =
                                  "border-[#78879d] bg-[#202e42] text-white";
                              }

                              return (
                                <div
                                  key={colIndex}
                                  className={`flex aspect-square items-center justify-center rounded-lg border-2 text-2xl font-black transition-all duration-100 sm:rounded-xl sm:text-3xl ${
                                    letter && !submittedGuess
                                      ? "scale-[1.03]"
                                      : ""
                                  } ${tileClass}`}
                                >
                                  {letter}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mx-auto w-full max-w-[480px] select-none space-y-2">
                    {KEYBOARD_ROWS.map((row, rowIndex) => (
                      <div
                        key={rowIndex}
                        className="flex justify-center gap-1.5 sm:gap-2"
                      >
                        {rowIndex === 2 && (
                          <button
                            type="button"
                            onClick={() => handleKeyPress("ENTER")}
                            disabled={busy}
                            className="min-w-[53px] rounded-md bg-[#344257] px-2 text-[10px] font-black text-white transition hover:bg-[#455873] active:scale-95 disabled:opacity-50 sm:min-w-[65px] sm:text-xs"
                          >
                            ENTER
                          </button>
                        )}

                        {row.split("").map((letter) => {
                          const status = keyboardStatuses[letter];
                          let keyClass = "bg-[#64748b] text-white";

                          if (status === "correct") {
                            keyClass = "bg-[#55e84f] text-[#07100a]";
                          } else if (status === "present") {
                            keyClass = "bg-[#d7ad37] text-[#111827]";
                          } else if (status === "absent") {
                            keyClass = "bg-[#344257] text-[#8995a7]";
                          }

                          return (
                            <button
                              key={letter}
                              type="button"
                              onClick={() => handleKeyPress(letter)}
                              disabled={busy}
                              className={`h-[48px] min-w-0 flex-1 rounded-md text-sm font-black transition active:scale-95 sm:h-[54px] sm:max-w-[43px] sm:text-base ${keyClass} disabled:opacity-50`}
                            >
                              {letter}
                            </button>
                          );
                        })}

                        {rowIndex === 2 && (
                          <button
                            type="button"
                            onClick={() => handleKeyPress("BACKSPACE")}
                            disabled={busy}
                            aria-label="Delete letter"
                            className="flex min-w-[53px] items-center justify-center rounded-md bg-[#344257] px-2 text-white transition hover:bg-[#455873] active:scale-95 disabled:opacity-50 sm:min-w-[65px]"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="h-5 w-5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z" />
                              <path d="m18 9-6 6m0-6 6 6" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mx-auto mt-5 max-w-sm">
                    <button
                      type="button"
                      onClick={() => void submitGuess()}
                      disabled={
                        busy ||
                        currentGuess.length !== 5 ||
                        guesses.length >= 6
                      }
                      className="w-full rounded-xl bg-[#55e84f] px-5 py-3.5 text-sm font-black tracking-widest text-[#07100a] transition hover:bg-[#82ff68] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busy ? "SUBMITTING..." : "SUBMIT GUESS"}
                    </button>
                  </div>

                  {guesses.length >= 6 && (
                    <p className="mt-4 text-center text-sm text-red-300">
                      You used all six guesses. Wait for your opponent to solve this word.
                    </p>
                  )}

                  <p className="mt-5 text-center text-[11px] text-[#8995a7]">
                    You can also use your physical keyboard.
                  </p>
                </div>
              </>
            )}

            {gameFinished && (
              <div className="rounded-3xl border border-[#55e84f]/20 bg-[#101927] p-8 text-center sm:p-12">
                <p className="text-xs font-bold tracking-[0.25em] text-[#55e84f]">
                  MATCH COMPLETE
                </p>
                <h2 className="mt-4 text-4xl font-black sm:text-5xl">
                  {winnerText}
                </h2>
                <p className="mt-3 text-[#a9b1c0]">
                  {yourScore} – {opponentScore}
                </p>
                <p className="mt-4 text-sm text-[#8995a7]">
                  {yourScore > opponentScore
                    ? "Amazing run. You outsolved your opponent!"
                    : yourScore < opponentScore
                      ? "Good race. Challenge them again and take the win!"
                      : "An evenly matched race. Run it back!"}
                </p>
                <button
                  onClick={leaveMatch}
                  className="mt-8 rounded-xl bg-[#55e84f] px-7 py-3 font-black text-[#07100a] transition hover:bg-[#82ff68]"
                >
                  BACK TO WORD RUSH
                </button>
              </div>
            )}

            {matchData.match.status === "declined" && (
              <div className="rounded-3xl border border-[#afc2d9]/15 bg-[#101927] p-8 text-center">
                <h2 className="text-2xl font-bold">Invitation declined</h2>
                <button
                  onClick={leaveMatch}
                  className="mt-5 rounded-xl bg-[#55e84f] px-6 py-3 font-bold text-[#07100a]"
                >
                  Back to lobby
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
