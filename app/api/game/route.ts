
import { NextResponse } from "next/server";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "crypto";
import words from "an-array-of-english-words";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";

import {
  getRandomPracticeWord,
  getWordEntry,
} from "@/lib/game/word-data-utils";

import type { WordDifficulty } from "@/lib/game/word-data";

const WORD_LENGTH = 5;
const MAX_GUESSES = 6;

const validWords = new Set(
  words
    .filter((word) => word.length === WORD_LENGTH && /^[a-z]+$/i.test(word))
    .map((word) => word.toUpperCase())
);

const ANSWERS = [
  "PLANT",
  "BRAVE",
  "LIGHT",
  "CRANE",
  "SMILE",
  "STONE",
  "GRAPE",
  "SHINE",
  "HEART",
  "FLAME",
];

type GameToken = {
  answer: string;
  mode: "daily" | "practice";
  difficulty?: WordDifficulty;
  attempts: number;
  guesses: string[];
  date: string;
  sessionId?: string;
  userId?: string;
};

function isWordDifficulty(value: unknown): value is WordDifficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

function getEncryptionKey() {
  const secret = process.env.GAME_SECRET;

  if (!secret) {
    throw new Error("GAME_SECRET is not configured.");
  }

  return createHash("sha256").update(secret).digest();
}

function encrypt(payload: GameToken) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);

  const tag = cipher.getAuthTag();

  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function decrypt(token: string): GameToken {
  const data = Buffer.from(token, "base64url");

  if (data.length < 29) {
    throw new Error("Invalid game token.");
  }

  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const encrypted = data.subarray(28);

  const decipher = createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return JSON.parse(decrypted.toString("utf8")) as GameToken;
}

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function getDailyAnswer() {
  const today = getToday();

  const dayNumber = Math.floor(
    new Date(`${today}T00:00:00Z`).getTime() / 86400000
  );

  return ANSWERS[
    ((dayNumber % ANSWERS.length) + ANSWERS.length) % ANSWERS.length
  ];
}

function getFeedback(guess: string, answer: string) {
  const result = Array(WORD_LENGTH).fill("absent");
  const remaining = answer.split("");

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === answer[i]) {
      result[i] = "correct";
      remaining[i] = "";
    }
  }

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === "correct") continue;

    const position = remaining.indexOf(guess[i]);

    if (position !== -1) {
      result[i] = "present";
      remaining[position] = "";
    }
  }

  return result;
}

function getFeedbackHistory(guesses: string[], answer: string) {
  return guesses.map((guess) => getFeedback(guess, answer));
}

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createSupabaseClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// Verify the user's JWT using Supabase claims verification.
async function getAuthenticatedUser(): Promise<{ id: string } | null> {
  const supabase = await createServerClient();

  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    console.error("Authentication verification failed:", error.message);
    return null;
  }

  const userId = data?.claims?.sub;

  if (typeof userId !== "string" || !userId) {
    return null;
  }

  return { id: userId };
}

function buildToken(
  answer: string,
  mode: "daily" | "practice",
  guesses: string[],
  sessionId?: string,
  userId?: string,
  difficulty?: WordDifficulty
): GameToken {
  return {
    answer,
    mode,
    ...(mode === "practice" && difficulty ? { difficulty } : {}),
    attempts: guesses.length,
    guesses,
    date: getToday(),
    ...(sessionId ? { sessionId } : {}),
    ...(userId ? { userId } : {}),
  };
}

function makeStartResponse(
  game: GameToken,
  status: "active" | "won" | "lost"
) {
  const feedbacks = getFeedbackHistory(game.guesses, game.answer);
  const entry = getWordEntry(game.answer);

  let clue: string | undefined;

  if (game.mode === "practice" && status === "active") {
    if (game.difficulty === "medium") {
      clue = entry?.meaning;
    } else if (game.difficulty === "hard") {
      clue = entry?.hint;
    }
  }

  return NextResponse.json({
    token: encrypt(game),
    mode: game.mode,
    difficulty: game.difficulty,
    clue,
    guesses: game.guesses,
    feedbacks,
    gameOver: status !== "active",
    won: status === "won",
    lost: status === "lost",
    answer: status === "active" ? undefined : game.answer,
    learning: status !== "active" ? entry : undefined,
  });
}

function makeTimedResponse(
  data: Record<string, unknown>,
  timings: {
    auth: number;
    database: number;
    total: number;
  }
) {
  const response = NextResponse.json(data);

  response.headers.set(
    "Server-Timing",
    [
      `auth;dur=${timings.auth.toFixed(2)}`,
      `database;dur=${timings.database.toFixed(2)}`,
      `total;dur=${timings.total.toFixed(2)}`,
    ].join(", ")
  );

  console.info("[Game API timing]", {
    authentication_ms: Number(timings.auth.toFixed(2)),
    database_ms: Number(timings.database.toFixed(2)),
    total_ms: Number(timings.total.toFixed(2)),
  });

  return response;
}

export async function POST(request: Request) {
  const requestStarted = performance.now();

  try {
    const body = await request.json();

    // START GAME
    if (body.action === "start") {
      const mode = body.mode === "daily" ? "daily" : "practice";

      const difficulty: WordDifficulty = isWordDifficulty(body.difficulty)
        ? body.difficulty
        : "easy";

      const today = getToday();

      const user = await getAuthenticatedUser();

      // Guests continue using encrypted-token gameplay.
      if (!user) {
        const answer =
          mode === "daily"
            ? getDailyAnswer()
            : getRandomPracticeWord(difficulty).word;

        const game = buildToken(
          answer,
          mode,
          [],
          undefined,
          undefined,
          mode === "practice" ? difficulty : undefined
        );

        return makeStartResponse(game, "active");
      }

      // Registered players have persistent database sessions.
      const admin = createAdminClient();

      // A daily game can only be created once per player per day.
      if (mode === "daily") {
        const { data: existingGame, error: lookupError } = await admin
          .from("game_sessions")
          .select("id, answer, guesses, status")
          .eq("user_id", user.id)
          .eq("mode", "daily")
          .eq("puzzle_date", today)
          .maybeSingle();

        if (lookupError) {
          throw lookupError;
        }

        if (existingGame) {
          const game = buildToken(
            existingGame.answer,
            mode,
            existingGame.guesses || [],
            existingGame.id,
            user.id
          );

          return makeStartResponse(game, existingGame.status);
        }
      }

      const answer =
        mode === "daily"
          ? getDailyAnswer()
          : getRandomPracticeWord(difficulty).word;

      const { data: newGame, error: insertError } = await admin
        .from("game_sessions")
        .insert({
          user_id: user.id,
          mode,
          puzzle_date: mode === "daily" ? today : null,
          answer,
          guesses: [],
          status: "active",
        })
        .select("id, answer, guesses, status")
        .single();

      // Another request may have created the daily game at the same time.
      if (insertError?.code === "23505" && mode === "daily") {
        const { data: existingGame, error: retryError } = await admin
          .from("game_sessions")
          .select("id, answer, guesses, status")
          .eq("user_id", user.id)
          .eq("mode", "daily")
          .eq("puzzle_date", today)
          .single();

        if (retryError || !existingGame) {
          throw retryError || insertError;
        }

        const game = buildToken(
          existingGame.answer,
          mode,
          existingGame.guesses || [],
          existingGame.id,
          user.id
        );

        return makeStartResponse(game, existingGame.status);
      }

      if (insertError || !newGame) {
        throw insertError || new Error("Could not create game.");
      }

      const game = buildToken(
        newGame.answer,
        mode,
        newGame.guesses || [],
        newGame.id,
        user.id,
        mode === "practice" ? difficulty : undefined
      );

      return makeStartResponse(game, newGame.status);
    }

    // SUBMIT GUESS
    if (body.action === "guess") {
      if (typeof body.token !== "string") {
        return NextResponse.json(
          { message: "Game session missing." },
          { status: 400 }
        );
      }

      const game = decrypt(body.token);

      const validAnswer =
        game.mode === "daily"
          ? ANSWERS.includes(game.answer)
          : game.difficulty
            ? isWordDifficulty(game.difficulty) &&
              getWordEntry(game.answer)?.difficulty === game.difficulty
            : ANSWERS.includes(game.answer);

      if (
        typeof game.answer !== "string" ||
        !validAnswer ||
        !Array.isArray(game.guesses) ||
        !Number.isInteger(game.attempts) ||
        game.attempts !== game.guesses.length ||
        (game.mode !== "daily" && game.mode !== "practice")
      ) {
        throw new Error("Invalid game session.");
      }

      if (game.mode === "daily" && game.date !== getToday()) {
        return NextResponse.json(
          {
            message:
              "Today's puzzle has expired. Start the new daily game.",
          },
          { status: 400 }
        );
      }

      const guess =
        typeof body.guess === "string"
          ? body.guess.toUpperCase()
          : "";

      if (!/^[A-Z]{5}$/.test(guess) || !validWords.has(guess)) {
        return NextResponse.json(
          { message: "That is not a valid five-letter word." },
          { status: 400 }
        );
      }

      if (game.attempts >= MAX_GUESSES) {
        return NextResponse.json(
          { message: "This game has ended." },
          { status: 400 }
        );
      }

      // Measure authentication separately.
      let user: { id: string } | null = null;
      let authenticationMs = 0;

      if (game.userId && game.sessionId) {
        const authStarted = performance.now();

        user = await getAuthenticatedUser();

        authenticationMs = performance.now() - authStarted;

        if (!user || user.id !== game.userId) {
          return NextResponse.json(
            {
              message:
                "Your game session is no longer valid. Please log in again.",
            },
            { status: 401 }
          );
        }
      }

      const feedback = getFeedback(guess, game.answer);
      const nextGuesses = [...game.guesses, guess];

      const won = guess === game.answer;
      const lost = !won && nextGuesses.length === MAX_GUESSES;

      const status = won ? "won" : lost ? "lost" : "active";

      // Measure the database operation separately.
      let databaseMs = 0;

      // Save registered-player progress using one atomic database operation.
      if (game.userId && game.sessionId && user) {
        const admin = createAdminClient();

        const databaseStarted = performance.now();

        const { data: updated, error: updateError } = await admin.rpc(
          "submit_game_guess",
          {
            p_session_id: game.sessionId,
            p_user_id: user.id,
            p_expected_guesses: game.guesses,
            p_next_guesses: nextGuesses,
            p_status: status,
          }
        );

        databaseMs = performance.now() - databaseStarted;

        if (updateError) {
          throw updateError;
        }

        if (updated !== true) {
          return NextResponse.json(
            {
              message:
                "Your game has changed in another session. Please refresh the page.",
            },
            { status: 409 }
          );
        }
      }

      const updatedGame = buildToken(
        game.answer,
        game.mode,
        nextGuesses,
        game.sessionId,
        game.userId,
        game.difficulty
      );

      const entry = getWordEntry(game.answer);

      const totalMs = performance.now() - requestStarted;

      return makeTimedResponse(
        {
          token: encrypt(updatedGame),
          feedback,
          won,
          lost,
          answer: won || lost ? game.answer : undefined,
          learning: won || lost ? entry : undefined,
          difficulty: game.difficulty,
          attempts: nextGuesses.length,
        },
        {
          auth: authenticationMs,
          database: databaseMs,
          total: totalMs,
        }
      );
    }

    return NextResponse.json(
      { message: "Unknown game action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Game API error:", error);

    return NextResponse.json(
      { message: "Unable to process the game request." },
      { status: 400 }
    );
  }
}
