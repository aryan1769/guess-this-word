
import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import words from "an-array-of-english-words";

const validWords = new Set(
  words
    .filter(
      (word) =>
        typeof word === "string" &&
        /^[a-zA-Z]{5}$/.test(word)
    )
    .map((word) => word.toUpperCase())
);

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

export async function POST(request: Request) {
  try {
    // Verify the signed-in user using their session.
    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      return NextResponse.json(
        { message: "Please log in before creating a challenge." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const secretWord =
      typeof body.secretWord === "string"
        ? body.secretWord.trim().toUpperCase()
        : "";

    if (title.length < 3 || title.length > 60) {
      return NextResponse.json(
        { message: "Challenge title must be between 3 and 60 characters." },
        { status: 400 }
      );
    }

    if (description.length > 180) {
      return NextResponse.json(
        { message: "Description cannot exceed 180 characters." },
        { status: 400 }
      );
    }

    if (!/^[A-Z]{5}$/.test(secretWord)) {
      return NextResponse.json(
        { message: "Your secret word must contain exactly five letters." },
        { status: 400 }
      );
    }

    if (!validWords.has(secretWord)) {
      return NextResponse.json(
        { message: "Please choose a valid English five-letter word." },
        { status: 400 }
      );
    }

    // Only the server uses the elevated Supabase key.
    const admin = createAdminClient();

    const { data: challenge, error: insertError } = await admin
      .from("custom_challenges")
      .insert({
        creator_id: data.user.id,
        title,
        description: description || null,
        secret_word: secretWord,
      })
      .select("id, title, description, created_at")
      .single();

    if (insertError || !challenge) {
      console.error("Challenge creation error:", insertError);

      return NextResponse.json(
        { message: "Could not save your challenge. Please try again." },
        { status: 500 }
      );
    }

    // The secret word is deliberately not returned.
    return NextResponse.json(
      {
        message: "Your challenge was created successfully.",
        challenge,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Challenge API error:", error);

    return NextResponse.json(
      { message: "Something went wrong while creating your challenge." },
      { status: 500 }
    );
  }
}
