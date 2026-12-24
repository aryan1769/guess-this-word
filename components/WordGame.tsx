
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const WORD_LENGTH = 5;
const MAX_GUESSES = 6;
const KEYBOARD_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

type TileStatus = "correct" | "present" | "absent" | "empty";
export type GameMode = "daily" | "practice";

type WordGameProps = {
  mode: GameMode;
};

export default function WordGame({ mode }: WordGameProps) {
  const [token, setToken] = useState("");
  const [guesses, setGuesses] = useState<string[]>([]);
  const [feedbacks, setFeedbacks] = useState<TileStatus[][]>([]);
  const [currentGuess, setCurrentGuess] = useState("");
  const [message, setMessage] = useState("Starting game...");
  const [gameOver, setGameOver] = useState(false);
  const [loading, setLoading] = useState(true);
  const [invalidWordOpen, setInvalidWordOpen] = useState(false);
  const [shakeNonce, setShakeNonce] = useState(0);
  const [celebrating, setCelebrating] = useState(false);

  // Close the invalid-word popup automatically after a short moment.
  useEffect(() => {
    if (!invalidWordOpen) return;
    const timeout = window.setTimeout(() => setInvalidWordOpen(false), 2300);
    return () => window.clearTimeout(timeout);
  }, [invalidWordOpen, shakeNonce]);

  // Keep the win celebration brief and avoid leaving confetti on screen.
  useEffect(() => {
    if (!celebrating) return;
    const timeout = window.setTimeout(() => setCelebrating(false), 4200);
    return () => window.clearTimeout(timeout);
  }, [celebrating]);

  const startGame = useCallback(async () => {
    setLoading(true);
    setMessage("Starting game...");
    setCurrentGuess("");
    setInvalidWordOpen(false);
    setCelebrating(false);

    try {
      const response = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", mode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not start game.");
      }

      setToken(data.token);
      setGuesses(Array.isArray(data.guesses) ? data.guesses : []);
      setFeedbacks(Array.isArray(data.feedbacks) ? data.feedbacks : []);
      setGameOver(Boolean(data.gameOver));

      if (data.won) {
        setMessage(
          mode === "daily"
            ? "You already solved today's puzzle. Great job!"
            : "You solved this practice game. Great job!"
        );
      } else if (data.lost) {
        setMessage(`Game over! The word was ${data.answer}.`);
      } else if (data.guesses?.length > 0) {
        setMessage("Your saved game has been restored. Keep going!");
      } else {
        setMessage(
          mode === "daily"
            ? "Today's puzzle is ready. Good luck!"
            : "Practice game started. Good luck!"
        );
      }
    } catch (error) {
      console.error(error);
      setMessage("Could not start the game. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void startGame();
  }, [startGame]);

  const submitGuess = useCallback(async () => {
    if (gameOver || loading) return;

    if (!token) {
      setMessage("Game is still loading. Please wait.");
      return;
    }

    if (currentGuess.length !== WORD_LENGTH) {
      setMessage("Enter a five-letter word.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "guess",
          token,
          guess: currentGuess,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // The API rejects words that are not in its dictionary.
        setShakeNonce((value) => value + 1);
        setInvalidWordOpen(true);
        setMessage(data.message || "That word is not in the dictionary.");
        return;
      }

      setToken(data.token);
      setGuesses((previous) => [...previous, currentGuess]);
      setFeedbacks((previous) => [...previous, data.feedback]);
      setCurrentGuess("");

      if (data.won) {
        setGameOver(true);
        setCelebrating(true);
        setMessage(
          mode === "daily"
            ? "Amazing! You found today's word!"
            : "Amazing! You solved the practice word!"
        );
      } else if (data.lost) {
        setGameOver(true);
        setMessage(`Game over! The word was ${data.answer}.`);
      } else {
        setMessage("Good guess. Keep going!");
      }
    } catch (error) {
      console.error(error);
      setMessage("Could not submit your guess. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [currentGuess, gameOver, loading, mode, token]);

  const handleKey = useCallback(
    (key: string) => {
      // Any keyboard action dismisses the invalid-word notice immediately.
      setInvalidWordOpen(false);
      if (gameOver || loading) return;

      if (key === "ENTER") {
        void submitGuess();
      } else if (key === "BACKSPACE") {
        setCurrentGuess((value) => value.slice(0, -1));
        setMessage("");
      } else if (/^[A-Z]$/.test(key) && currentGuess.length < WORD_LENGTH) {
        setCurrentGuess((value) => value + key);
        setMessage("");
      }
    },
    [currentGuess.length, gameOver, loading, submitGuess]
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;

      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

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
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKey]);

  const keyboardStatuses = useMemo(() => {
    const statuses: Record<string, TileStatus> = {};

    const priority: Record<TileStatus, number> = {
      empty: 0,
      absent: 1,
      present: 2,
      correct: 3,
    };

    feedbacks.forEach((feedback, rowIndex) => {
      const guess = guesses[rowIndex];
      if (!guess) return;

      guess.split("").forEach((letter, index) => {
        const status = feedback[index] || "empty";

        if (
          !statuses[letter] ||
          priority[status] > priority[statuses[letter]]
        ) {
          statuses[letter] = status;
        }
      });
    });

    return statuses;
  }, [feedbacks, guesses]);

  return (
    <main className="site-shell">
      {invalidWordOpen && (
        <div
          className="word-feedback-backdrop"
          role="presentation"
          onClick={() => setInvalidWordOpen(false)}
        >
          <div
            className="word-feedback-modal word-feedback-invalid"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="invalid-word-title"
          >
            <div className="word-feedback-icon" aria-hidden="true">✕</div>
            <p className="word-feedback-eyebrow">NICE TRY — ONE MORE GO</p>
            <h2 id="invalid-word-title">WORD NOT FOUND!</h2>
            <p className="word-feedback-copy">
              That word isn't in our dictionary. Try another five-letter word.
            </p>
            <button
              type="button"
              className="word-feedback-button"
              onClick={() => setInvalidWordOpen(false)}
            >
              GOT IT
            </button>
          </div>
        </div>
      )}

      {celebrating && (
        <div className="win-celebration" aria-hidden="true">
          <div className="win-celebration-message">
            <span className="win-celebration-sparkle">✦ ✧ ✦</span>
            <strong>YOU GOT IT!</strong>
            <span>BRILLIANT GUESS!</span>
          </div>
          {Array.from({ length: 76 }).map((_, index) => (
            <span
              className="win-confetti-piece"
              key={index}
              style={{
                left: `${(index * 37) % 100}%`,
                animationDelay: `${(index % 19) * 0.075}s`,
                animationDuration: `${2.6 + (index % 8) * 0.22}s`,
                transform: `rotate(${(index * 53) % 360}deg)`,
                backgroundColor: [
                  "#55e84f", "#f2d51d", "#55c7ff", "#ff6b9a", "#b58cff", "#ffffff"
                ][index % 6],
                width: `${7 + (index % 5) * 2}px`,
                height: `${10 + (index % 6) * 2}px`,
              }}
            />
          ))}
        </div>
      )}

      <section className="game-section" id="word-game">
        <div className="game-heading">
          <span className="section-label">
            {mode === "daily" ? "THE DAILY PUZZLE" : "PRACTICE MODE"}
          </span>

          <h1>
            {mode === "daily"
              ? "Can you find today's word?"
              : "Practice your guessing skills."}
          </h1>

          <p>
            {mode === "daily"
              ? "One shared five-letter puzzle. Six attempts. A new word every day."
              : "Unlimited rounds to build your vocabulary and sharpen your strategy."}
          </p>
        </div>

        <div className="game-board">
          <div className="board-top">
            <span>
              {mode === "daily" ? "DAILY GAME · LIVE" : "PRACTICE GAME"}
            </span>
            <span>
              {guesses.length}/{MAX_GUESSES} GUESSES
            </span>
          </div>

          <div className="guess-grid" aria-label="Six rows of five letter tiles">
            {Array.from({ length: MAX_GUESSES }).map((_, row) => {
              const guess =
                guesses[row] || (row === guesses.length ? currentGuess : "");
              const feedback = feedbacks[row] || [];

              return (
                <div
                  className={`guess-row ${
                    invalidWordOpen && row === guesses.length
                      ? `wrong-guess-shake wrong-guess-shake-${shakeNonce % 2}`
                      : ""
                  }`}
                  key={row}
                >
                  {Array.from({ length: WORD_LENGTH }).map((_, col) => {
                    const letter = guess[col] || "";
                    const status = feedback[col] || "empty";

                    return (
                      <div
                        key={col}
                        className={`guess-tile ${status} ${
                          letter && status === "empty" ? "filled" : ""
                        }`}
                      >
                        {letter}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="game-message" aria-live="polite">
            {loading ? "Please wait..." : message}
          </div>

          <div className="game-keyboard" aria-label="On-screen keyboard">
            {KEYBOARD_ROWS.map((row, index) => (
              <div className="keyboard-row" key={index}>
                {index === 2 && (
                  <button
                    className="keyboard-key special-key"
                    onClick={() => handleKey("ENTER")}
                    disabled={loading || gameOver}
                    type="button"
                  >
                    ENTER
                  </button>
                )}

                {row.split("").map((letter) => (
                  <button
                    key={letter}
                    className={`keyboard-key ${keyboardStatuses[letter] || ""}`}
                    onClick={() => handleKey(letter)}
                    disabled={loading || gameOver}
                    type="button"
                  >
                    {letter}
                  </button>
                ))}

                {index === 2 && (
                  <button
                    className="keyboard-key special-key"
                    onClick={() => handleKey("BACKSPACE")}
                    disabled={loading || gameOver}
                    type="button"
                    aria-label="Backspace"
                  >
                    ⌫
                  </button>
                )}
              </div>
            ))}
          </div>

          {gameOver && mode === "practice" && (
            <button
              className="primary-button restart-button"
              onClick={() => void startGame()}
              disabled={loading}
              type="button"
            >
              Play another practice game ↻
            </button>
          )}
        </div>

        <div className="game-legend">
          <span>
            <i className="legend-correct" />
            Correct position
          </span>
          <span>
            <i className="legend-present" />
            Wrong position
          </span>
          <span>
            <i className="legend-absent" />
            Not in word
          </span>
        </div>

        <div className="daily-section">
          <div>
            <span className="section-label">
              {mode === "daily" ? "KEEP PLAYING" : "ONE DAILY PUZZLE"}
            </span>

            <h2>
              {mode === "daily"
                ? "Want more word practice?"
                : "Ready for today's challenge?"}
            </h2>

            <p>
              {mode === "daily"
                ? "Try unlimited practice rounds whenever you like."
                : "Everyone gets the same daily word. Can you solve it in six tries?"}
            </p>
          </div>

          <Link
            href={mode === "daily" ? "/practice" : "/daily"}
            className="outline-button"
          >
            {mode === "daily" ? "Go to practice →" : "Play daily word →"}
          </Link>
        </div>
      </section>

      <footer className="footer">
        <Link href="/" className="brand footer-brand">
          <span className="brand-name">
            GuessThisWord<span>.com</span>
          </span>
        </Link>

        <span>One word. Six tries. Endless competition.</span>
        <span>© 2026 GuessThisWord</span>
      </footer>
    </main>
  );
}
