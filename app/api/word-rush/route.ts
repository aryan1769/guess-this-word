
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import words from "an-array-of-english-words";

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

const WORD_POOL = [
  "APPLE", "BRAVE", "CHAIR", "DREAM", "FLAME",
  "GRAPE", "HEART", "LIGHT", "MONEY", "NIGHT",
  "OCEAN", "PLANT", "QUEEN", "SMILE", "STONE",
  "TRAIN", "WATER", "WORLD", "BREAD", "CLOUD",
  "DANCE", "EARTH", "FRUIT", "GREEN", "HOUSE",
  "JUICE", "LEMON", "MUSIC", "PEACE", "SHARE",
  "SLEEP", "SUGAR", "TIGER", "VOICE", "YOUNG",
];

const validWords = new Set(
  (words as string[])
    .filter((word) => /^[a-z]{5}$/i.test(word))
    .map((word) => word.toUpperCase())
);

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secret) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createSupabaseClient(url, secret, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;
  return user;
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

async function getMatchData(
  admin: ReturnType<typeof createAdminClient>,
  matchId: string,
  userId: string
) {
  const { data: match, error } = await admin
    .from("word_rush_matches")
    .select("*")
    .eq("id", matchId)
    .maybeSingle();

  if (error) throw error;

  if (!match) {
    return { error: "Match not found.", status: 404 };
  }

  if (match.player1_id !== userId && match.player2_id !== userId) {
    return { error: "You are not part of this match.", status: 403 };
  }

  const playerIds = [match.player1_id, match.player2_id];

  const { data: profiles, error: profileError } = await admin
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .in("id", playerIds);

  if (profileError) throw profileError;

  let currentWord: string | null = null;

  if (
    match.status === "active" &&
    match.current_word_index < 10
  ) {
    const { data: word, error: wordError } = await admin
      .from("word_rush_words")
      .select("answer")
      .eq("match_id", matchId)
      .eq("word_index", match.current_word_index)
      .maybeSingle();

    if (wordError) throw wordError;
    currentWord = word?.answer ?? null;
  }

  return {
    match,
    profiles: profiles ?? [],
    currentWord,
    yourPlayerNumber: match.player1_id === userId ? 1 : 2,
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to use WORD RUSH." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const matchId = request.nextUrl.searchParams.get("matchId");

    if (matchId) {
      const result = await getMatchData(admin, matchId, user.id);

      if ("error" in result) {
        return NextResponse.json(
          { error: result.error },
          { status: result.status }
        );
      }

      return NextResponse.json(result);
    }

    const { data: friendships, error: friendshipError } = await admin
      .from("friendships")
      .select("requester_id, addressee_id")
      .eq("status", "accepted")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (friendshipError) throw friendshipError;

    const friendIds = (friendships ?? []).map((friendship) =>
      friendship.requester_id === user.id
        ? friendship.addressee_id
        : friendship.requester_id
    );

    const { data: friends, error: friendsError } = friendIds.length
      ? await admin
          .from("profiles")
          .select("id, username, display_name, avatar_url")
          .in("id", friendIds)
          .order("username")
      : { data: [], error: null };

    if (friendsError) throw friendsError;

    const { data: invitations, error: invitationError } = await admin
      .from("word_rush_matches")
      .select("id, player1_id, player2_id, status, created_at")
      .eq("player2_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (invitationError) throw invitationError;

    const invitationPlayerIds = (invitations ?? []).map(
      (invitation) => invitation.player1_id
    );

    const { data: invitationProfiles, error: invitationProfilesError } =
      invitationPlayerIds.length
        ? await admin
            .from("profiles")
            .select("id, username, display_name, avatar_url")
            .in("id", invitationPlayerIds)
        : { data: [], error: null };

    if (invitationProfilesError) throw invitationProfilesError;

    const profileMap = new Map(
      (invitationProfiles ?? []).map((profile) => [profile.id, profile])
    );

    const { data: recentMatches, error: recentError } = await admin
      .from("word_rush_matches")
      .select(
        "id, player1_id, player2_id, status, player1_score, player2_score, created_at, completed_at"
      )
      .or(`player1_id.eq.${user.id},player2_id.eq.${user.id}`)
      .order("created_at", { ascending: false })
      .limit(10);

    if (recentError) throw recentError;

    return NextResponse.json({
      friends: friends ?? [],
      invitations: (invitations ?? []).map((invitation) => ({
        ...invitation,
        inviter: profileMap.get(invitation.player1_id) ?? null,
      })),
      recentMatches: recentMatches ?? [],
    });
  } catch (error) {
    console.error("WORD RUSH GET error:", error);

    return NextResponse.json(
      { error: "Could not load WORD RUSH." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to play WORD RUSH." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const action = body.action;
    const admin = createAdminClient();

    // Send a match invitation to an accepted friend.
    if (action === "invite") {
      const opponentId = body.opponentId;

      if (
        typeof opponentId !== "string" ||
        opponentId === user.id
      ) {
        return NextResponse.json(
          { error: "Choose a valid friend." },
          { status: 400 }
        );
      }

      const { data: friendship, error: friendshipError } = await admin
        .from("friendships")
        .select("id")
        .eq("status", "accepted")
        .or(
          `and(requester_id.eq.${user.id},addressee_id.eq.${opponentId}),and(requester_id.eq.${opponentId},addressee_id.eq.${user.id})`
        )
        .maybeSingle();

      if (friendshipError) throw friendshipError;

      if (!friendship) {
        return NextResponse.json(
          { error: "WORD RUSH invitations are only available to accepted friends." },
          { status: 403 }
        );
      }

      const { data: existing, error: existingError } = await admin
        .from("word_rush_matches")
        .select("id")
        .eq("status", "pending")
        .or(
          `and(player1_id.eq.${user.id},player2_id.eq.${opponentId}),and(player1_id.eq.${opponentId},player2_id.eq.${user.id})`
        )
        .maybeSingle();

      if (existingError) throw existingError;

      if (existing) {
        return NextResponse.json(
          { error: "You already have a pending invitation with this friend." },
          { status: 409 }
        );
      }

      const { data: match, error: matchError } = await admin
        .from("word_rush_matches")
        .insert({
          player1_id: user.id,
          player2_id: opponentId,
          status: "pending",
        })
        .select("id")
        .single();

      if (matchError) throw matchError;

      const selectedWords = shuffle(WORD_POOL).slice(0, 10);

      const { error: wordsError } = await admin
        .from("word_rush_words")
        .insert(
          selectedWords.map((answer, index) => ({
            match_id: match.id,
            word_index: index,
            answer,
          }))
        );

      if (wordsError) {
        await admin
          .from("word_rush_matches")
          .delete()
          .eq("id", match.id);

        throw wordsError;
      }

      return NextResponse.json({
        success: true,
        matchId: match.id,
        message: "Invitation sent!",
      });
    }

    // Accept an invitation and start the 10-minute match.
    if (action === "accept") {
      const matchId = body.matchId;

      if (typeof matchId !== "string") {
        return NextResponse.json(
          { error: "A match ID is required." },
          { status: 400 }
        );
      }

      const now = new Date();
      const endsAt = new Date(now.getTime() + 600 * 1000);

      const { data: match, error } = await admin
        .from("word_rush_matches")
        .update({
          status: "active",
          started_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
        })
        .eq("id", matchId)
        .eq("player2_id", user.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!match) {
        return NextResponse.json(
          { error: "This invitation is no longer available." },
          { status: 409 }
        );
      }

      return NextResponse.json({
        success: true,
        matchId: match.id,
      });
    }

    // Decline an invitation.
    if (action === "decline") {
      const matchId = body.matchId;

      if (typeof matchId !== "string") {
        return NextResponse.json(
          { error: "A match ID is required." },
          { status: 400 }
        );
      }

      const { data: match, error } = await admin
        .from("word_rush_matches")
        .update({ status: "declined" })
        .eq("id", matchId)
        .eq("player2_id", user.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!match) {
        return NextResponse.json(
          { error: "This invitation is no longer available." },
          { status: 409 }
        );
      }

      return NextResponse.json({ success: true });
    }

    // Submit a guess for the current shared word.
    if (action === "guess") {
      const matchId = body.matchId;
      const guess =
        typeof body.guess === "string"
          ? body.guess.trim().toUpperCase()
          : "";
      const wordIndex = body.wordIndex;

      if (
        typeof matchId !== "string" ||
        typeof wordIndex !== "number" ||
        !Number.isInteger(wordIndex) ||
        !/^[A-Z]{5}$/.test(guess)
      ) {
        return NextResponse.json(
          { error: "Enter a valid five-letter guess." },
          { status: 400 }
        );
      }

      if (!validWords.has(guess)) {
        return NextResponse.json(
          { error: "That word is not in the dictionary." },
          { status: 400 }
        );
      }

      const { data, error } = await admin.rpc(
        "word_rush_submit_guess",
        {
          p_match_id: matchId,
          p_player_id: user.id,
          p_word_index: wordIndex,
          p_guess: guess,
        }
      );

      if (error) throw error;

      if (!data?.success) {
        const latest = await getMatchData(admin, matchId, user.id);

        return NextResponse.json({
          ...data,
          latest: "error" in latest ? null : latest,
        });
      }

      if (data.correct) {
        const latest = await getMatchData(admin, matchId, user.id);

        return NextResponse.json({
          ...data,
          latest: "error" in latest ? null : latest,
        });
      }

      return NextResponse.json(data);
    }

    return NextResponse.json(
      { error: "Invalid WORD RUSH action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("WORD RUSH POST error:", error);

    return NextResponse.json(
      { error: "Something went wrong with WORD RUSH." },
      { status: 500 }
    );
  }
}
