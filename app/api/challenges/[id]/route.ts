
import { NextResponse } from "next/server";
import {
  randomUUID,
  randomBytes,
  createCipheriv,
  createDecipheriv,
  createHash,
} from "crypto";

import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import words from "an-array-of-english-words";

const MAX_GUESSES = 6;

const validWords = new Set(
  words
    .filter(
      (word) =>
        typeof word === "string" &&
        /^[a-zA-Z]{5}$/.test(word)
    )
    .map((word) => word.toUpperCase())
);

type ChallengeToken = {
  challengeId: string;
  attemptId: string;
  answer: string;
  guesses: string[];
  userId: string | null;
  guestId: string | null;
};

function getEncryptionKey() {
  const secret = process.env.GAME_SECRET;

  if (!secret) {
    throw new Error("GAME_SECRET is missing.");
  }

  return createHash("sha256").update(secret).digest();
}

// AES-256-GCM requires a 12-byte IV.
function encryptToken(value: ChallengeToken) {
  const iv = randomBytes(12);

  const cipher = createCipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    iv
  );

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
  ]);

  const tag = cipher.getAuthTag();

  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function decryptToken(token: string): ChallengeToken {
  const data = Buffer.from(token, "base64url");

  // 12-byte IV + 16-byte authentication tag + encrypted data.
  if (data.length < 29) {
    throw new Error("Invalid challenge token.");
  }

  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const encrypted = data.subarray(28);

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    iv
  );

  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return JSON.parse(decrypted.toString("utf8")) as ChallengeToken;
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

async function getAuthenticatedUser() {
  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return data.user;
}

function getFeedback(guess: string, answer: string) {
  const result: Array<"correct" | "present" | "absent"> =
    Array(5).fill("absent");

  const remaining = answer.split("");

  // First pass: exact matches.
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) {
      result[i] = "correct";
      remaining[i] = "";
    }
  }

  // Second pass: letters in the wrong position.
  for (let i = 0; i < 5; i++) {
    if (result[i] === "correct") continue;

    const matchIndex = remaining.indexOf(guess[i]);

    if (matchIndex !== -1) {
      result[i] = "present";
      remaining[matchIndex] = "";
    }
  }

  return result;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const admin = createAdminClient();

    const { data: challenge, error } = await admin
      .from("custom_challenges")
      .select("id, title, description, is_active, created_at")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;

    if (!challenge || !challenge.is_active) {
      return NextResponse.json(
        { message: "This challenge is unavailable." },
        { status: 404 }
      );
    }

    // Never return secret_word from this endpoint.
    return NextResponse.json({ challenge });
  } catch (error) {
    console.error("Challenge loading error:", error);

    return NextResponse.json(
      { message: "Could not load this challenge." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const admin = createAdminClient();

    // START A CHALLENGE ATTEMPT
    if (body.action === "start") {
      const { data: challenge, error: challengeError } = await admin
        .from("custom_challenges")
        .select("id, secret_word, is_active")
        .eq("id", id)
        .maybeSingle();

      if (challengeError) throw challengeError;

      if (!challenge || !challenge.is_active) {
        return NextResponse.json(
          { message: "This challenge is unavailable." },
          { status: 404 }
        );
      }

      const user = await getAuthenticatedUser();
      const guestId = user ? null : randomUUID();

      const { data: attempt, error: attemptError } = await admin
        .from("challenge_attempts")
        .insert({
          challenge_id: id,
          player_user_id: user?.id ?? null,
          guest_id: guestId,
          guesses: [],
          status: "active",
        })
        .select("id")
        .single();

      if (attemptError || !attempt) {
        throw attemptError || new Error("Could not start attempt.");
      }

      const token = encryptToken({
        challengeId: id,
        attemptId: attempt.id,
        answer: challenge.secret_word,
        guesses: [],
        userId: user?.id ?? null,
        guestId,
      });

      return NextResponse.json({
        token,
        guesses: [],
        attempts: 0,
      });
    }

    // SUBMIT A GUESS
    if (body.action === "guess") {
      if (typeof body.token !== "string") {
        return NextResponse.json(
          { message: "Challenge session is missing." },
          { status: 400 }
        );
      }

      const game = decryptToken(body.token);

      if (
        game.challengeId !== id ||
        typeof game.answer !== "string" ||
        !/^[A-Z]{5}$/.test(game.answer) ||
        !Array.isArray(game.guesses) ||
        game.guesses.length > MAX_GUESSES ||
        game.guesses.some(
          (savedGuess) =>
            typeof savedGuess !== "string" ||
            !/^[A-Z]{5}$/.test(savedGuess)
        ) ||
        (!game.userId && !game.guestId)
      ) {
        return NextResponse.json(
          { message: "Invalid challenge session." },
          { status: 400 }
        );
      }

      const guess =
        typeof body.guess === "string"
          ? body.guess.toUpperCase()
          : "";

      if (!/^[A-Z]{5}$/.test(guess) || !validWords.has(guess)) {
        return NextResponse.json(
          { message: "Enter a valid five-letter English word." },
          { status: 400 }
        );
      }

      if (game.guesses.length >= MAX_GUESSES) {
        return NextResponse.json(
          { message: "This challenge attempt has ended." },
          { status: 400 }
        );
      }

      // Verify that the player still owns this attempt.
      if (game.userId) {
        const user = await getAuthenticatedUser();

        if (!user || user.id !== game.userId) {
          return NextResponse.json(
            { message: "Please log in again to continue." },
            { status: 401 }
          );
        }
      }

      let attemptQuery = admin
        .from("challenge_attempts")
        .select("id, guesses, status")
        .eq("id", game.attemptId)
        .eq("challenge_id", id);

      if (game.userId) {
        attemptQuery = attemptQuery.eq(
          "player_user_id",
          game.userId
        );
      } else {
        attemptQuery = attemptQuery.eq(
          "guest_id",
          game.guestId
        );
      }

      const { data: savedAttempt, error: lookupError } =
        await attemptQuery.maybeSingle();

      if (lookupError) throw lookupError;

      if (
        !savedAttempt ||
        savedAttempt.status !== "active" ||
        JSON.stringify(savedAttempt.guesses || []) !==
          JSON.stringify(game.guesses)
      ) {
        return NextResponse.json(
          {
            message:
              "This attempt has changed or ended. Please refresh the challenge.",
          },
          { status: 409 }
        );
      }

      const nextGuesses = [...game.guesses, guess];
      const feedback = getFeedback(guess, game.answer);

      const won = guess === game.answer;
      const lost = !won && nextGuesses.length === MAX_GUESSES;
      const status = won ? "won" : lost ? "lost" : "active";

      const { data: updatedAttempt, error: updateError } = await admin
        .from("challenge_attempts")
        .update({
          guesses: nextGuesses,
          status,
          completed_at:
            won || lost ? new Date().toISOString() : null,
        })
        .eq("id", game.attemptId)
        .eq("status", "active")
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!updatedAttempt) {
        return NextResponse.json(
          { message: "This attempt has already ended. Please refresh." },
          { status: 409 }
        );
      }

      const token = encryptToken({
        ...game,
        guesses: nextGuesses,
      });

      return NextResponse.json({
        token,
        feedback,
        guesses: nextGuesses,
        won,
        lost,
        answer: won || lost ? game.answer : undefined,
        attempts: nextGuesses.length,
      });
    }

    return NextResponse.json(
      { message: "Unknown challenge action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Challenge API error:", error);

    return NextResponse.json(
      { message: "Unable to process this challenge." },
      { status: 400 }
    );
  }
}
