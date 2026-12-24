"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const WORD_LENGTH = 5;
const MAX_GUESSES = 6;

type TileStatus = "correct" | "present" | "absent" | "empty";

type Challenge = {
  id: string;
  title: string;
  description: string | null;
  is_active: boolean;
};

const KEYBOARD_ROWS = [
  "QWERTYUIOP",
  "ASDFGHJKL",
  "ZXCVBNM",
];

export default function ChallengeGame({
  challengeId,
}: {
  challengeId: string;
}) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [token, setToken] = useState("");
  const [guesses, setGuesses] = useState<string[]>([]);
  const [feedbacks, setFeedbacks] = useState<TileStatus[][]>([]);
  const [currentGuess, setCurrentGuess] = useState("");
  const [message, setMessage] = useState("Loading challenge...");
  const [loading, setLoading] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [answer, setAnswer] = useState("");

  const startChallenge = useCallback(async () => {
    setLoading(true);
    setMessage("Starting challenge...");

    try {
      const response = await fetch(`/api/challenges/${challengeId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "start" }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not start challenge.");
      }

      setToken(data.token);
      setGuesses([]);
      setFeedbacks([]);
      setCurrentGuess("");
      setGameOver(false);
      setAnswer("");
      setMessage("Challenge started. Good luck!");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not start this challenge."
      );
    } finally {
      setLoading(false);
    }
  }, [challengeId]);

  useEffect(() => {
    let cancelled = false;

    async function loadChallenge() {
      try {
        const response = await fetch(`/api/challenges/${challengeId}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Challenge not found.");
        }

        if (cancelled) return;

        setChallenge(data.challenge);

        const startResponse = await fetch(
          `/api/challenges/${challengeId}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ action: "start" }),
          }
        );

        const startData = await startResponse.json();

        if (!startResponse.ok) {
          throw new Error(
            startData.message || "Could not start challenge."
          );
        }

        if (cancelled) return;

        setToken(startData.token);
        setMessage("Challenge started. Good luck!");
      } catch (error) {
        if (cancelled) return;

        console.error(error);
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not load this challenge."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadChallenge();

    return () => {
      cancelled = true;
    };
  }, [challengeId]);

  const submitGuess = useCallback(async () => {
    if (loading || gameOver) return;

    if (!token) {
      setMessage("Challenge is still loading. Please wait.");
      return;
    }

    if (currentGuess.length !== WORD_LENGTH) {
      setMessage("Enter a five-letter word.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/challenges/${challengeId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "guess",
          token,
          guess: currentGuess,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not submit your guess.");
        return;
      }

      setToken(data.token);
      setGuesses((previous) => [...previous, currentGuess]);
      setFeedbacks((previous) => [...previous, data.feedback]);
      setCurrentGuess("");

      if (data.won) {
        setGameOver(true);
        setAnswer(data.answer);
        setMessage("Amazing! You solved the challenge!");
      } else if (data.lost) {
        setGameOver(true);
        setAnswer(data.answer);
        setMessage(`Challenge complete. The word was ${data.answer}.`);
      } else {
        setMessage("Good guess. Keep going!");
      }
    } catch (error) {
      console.error(error);
      setMessage("Could not submit your guess. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [challengeId, currentGuess, gameOver, loading, token]);

  const handleKey = useCallback(
    (key: string) => {
      if (loading || gameOver) return;

      if (key === "ENTER") {
        submitGuess();
        return;
      }

      if (key === "BACKSPACE") {
        setCurrentGuess((value) => value.slice(0, -1));
        setMessage("");
        return;
      }

      if (/^[A-Z]$/.test(key) && currentGuess.length < WORD_LENGTH) {
        setCurrentGuess((value) => value + key);
        setMessage("");
      }
    },
    [currentGuess, gameOver, loading, submitGuess]
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const key = event.key.toUpperCase();

      if (key === "ENTER") {
        event.preventDefault();
        handleKey("ENTER");
      } else if (key === "BACKSPACE") {
        handleKey("BACKSPACE");
      } else if (/^[A-Z]$/.test(key)) {
        handleKey(key);
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleKey]);

  const keyboardStatuses: Record<string, TileStatus> = {};

  feedbacks.forEach((feedback, rowIndex) => {
    const guess = guesses[rowIndex];

    if (!guess) return;

    guess.split("").forEach((letter, index) => {
      const status = feedback[index];
      const previous = keyboardStatuses[letter];

      const priority = {
        empty: 0,
        absent: 1,
        present: 2,
        correct: 3,
      };

      if (!previous || priority[status] > priority[previous]) {
        keyboardStatuses[letter] = status;
      }
    });
  });

  function tileClass(status: TileStatus) {
    if (status === "correct") {
      return "border-emerald-400 bg-emerald-500 text-black";
    }

    if (status === "present") {
      return "border-yellow-400 bg-yellow-400 text-black";
    }

    if (status === "absent") {
      return "border-zinc-700 bg-zinc-800 text-white";
    }

    return "border-zinc-700 bg-zinc-950 text-white";
  }

  return (
    <main className="min-h-screen bg-[#080b0a] px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-5">
          <Link
            href="/"
            className="text-lg font-black tracking-[0.18em] text-lime-400"
          >
            GUESS THIS WORD
          </Link>

          <Link
            href="/challenges"
            className="text-sm text-zinc-400 transition hover:text-lime-400"
          >
            Create challenge
          </Link>
        </header>

        <section className="mx-auto mt-10 max-w-xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-lime-400">
            Custom challenge
          </p>

          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {challenge?.title || "Loading challenge"}
          </h1>

          {challenge?.description && (
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-zinc-400">
              {challenge.description}
            </p>
          )}

          <div className="mt-5 flex items-center justify-center gap-3 text-xs text-zinc-500">
            <span className="rounded-full border border-white/10 px-3 py-1.5">
              5 letters
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1.5">
              6 attempts
            </span>
          </div>
        </section>

        <section className="mx-auto mt-8 max-w-[340px]">
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: MAX_GUESSES }).map((_, rowIndex) =>
              Array.from({ length: WORD_LENGTH }).map((_, letterIndex) => {
                const submitted = guesses[rowIndex];

                const letter =
                  submitted?.[letterIndex] ??
                  (rowIndex === guesses.length
                    ? currentGuess[letterIndex] || ""
                    : "");

                const status =
                  feedbacks[rowIndex]?.[letterIndex] ?? "empty";

                return (
                  <div
                    key={`${rowIndex}-${letterIndex}`}
                    className={`flex aspect-square items-center justify-center rounded-lg border-2 text-2xl font-black transition ${tileClass(
                      status
                    )}`}
                  >
                    {letter}
                  </div>
                );
              })
            )}
          </div>
        </section>

        <p
          aria-live="polite"
          className="mx-auto mt-6 min-h-6 max-w-xl text-center text-sm font-medium text-zinc-300"
        >
          {message}
        </p>

        {answer && (
          <p className="mt-2 text-center text-sm text-lime-400">
            Answer: <strong className="tracking-widest">{answer}</strong>
          </p>
        )}

        <section className="mx-auto mt-6 max-w-[390px]">
          {KEYBOARD_ROWS.map((row, rowIndex) => (
            <div
              key={row}
              className="mb-2 flex justify-center gap-1.5"
            >
              {rowIndex === 2 && (
                <button
                  onClick={() => handleKey("ENTER")}
                  disabled={loading || gameOver}
                  className="rounded-md bg-lime-400 px-2 text-xs font-black text-black disabled:opacity-40"
                >
                  ENTER
                </button>
              )}

              {row.split("").map((letter) => {
                const status = keyboardStatuses[letter] || "empty";

                let keyClass = "bg-zinc-700 text-white";

                if (status === "correct") {
                  keyClass = "bg-emerald-500 text-black";
                } else if (status === "present") {
                  keyClass = "bg-yellow-400 text-black";
                } else if (status === "absent") {
                  keyClass = "bg-zinc-900 text-zinc-500";
                }

                return (
                  <button
                    key={letter}
                    onClick={() => handleKey(letter)}
                    disabled={loading || gameOver}
                    className={`h-11 min-w-0 flex-1 rounded-md text-sm font-bold transition hover:brightness-110 disabled:opacity-50 ${keyClass}`}
                  >
                    {letter}
                  </button>
                );
              })}

              {rowIndex === 2 && (
                <button
                  onClick={() => handleKey("BACKSPACE")}
                  disabled={loading || gameOver}
                  className="rounded-md bg-zinc-700 px-2 text-xs font-bold text-white disabled:opacity-40"
                >
                  DEL
                </button>
              )}
            </div>
          ))}
        </section>

        {gameOver && (
          <div className="mt-8 text-center">
            <button
              onClick={startChallenge}
              disabled={loading}
              className="rounded-xl bg-lime-400 px-6 py-3 font-bold text-black transition hover:bg-lime-300 disabled:opacity-50"
            >
              Play again
            </button>
          </div>
        )}

        <footer className="mt-12 text-center text-xs text-zinc-600">
          One word. Six tries. Endless competition.
        </footer>
      </div>
    </main>
  );
}