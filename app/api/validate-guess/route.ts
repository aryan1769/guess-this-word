
import { NextResponse } from "next/server";
import words from "an-array-of-english-words";

// Keep the dictionary on the server.
const validWords = new Set(
  words
    .filter(
      (word) =>
        word.length === 5 && /^[a-z]+$/i.test(word)
    )
    .map((word) => word.toUpperCase())
);

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const guess =
      typeof body.guess === "string"
        ? body.guess.toUpperCase()
        : "";

    if (!/^[A-Z]{5}$/.test(guess)) {
      return NextResponse.json(
        { valid: false, message: "Enter a five-letter word." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: validWords.has(guess),
      message: validWords.has(guess)
        ? "Valid word"
        : "Word not found. Try another word.",
    });
  } catch {
    return NextResponse.json(
      { valid: false, message: "Unable to validate word." },
      { status: 400 }
    );
  }
}
