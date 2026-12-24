
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

type GameSession = {
  mode: "daily" | "practice";
  puzzle_date: string | null;
  status: "active" | "won" | "lost";
  guesses: string[];
  started_at: string;
  completed_at: string | null;
};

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

  if (error || !user) {
    return null;
  }

  return user;
}

function calculateStreaks(sessions: GameSession[]) {
  const dailyWinDates = [
    ...new Set(
      sessions
        .filter(
          (session) =>
            session.mode === "daily" &&
            session.status === "won" &&
            session.puzzle_date
        )
        .map((session) => session.puzzle_date as string)
    ),
  ].sort();

  if (dailyWinDates.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
    };
  }

  const dateToNumber = (date: string) =>
    Math.floor(new Date(`${date}T00:00:00.000Z`).getTime() / 86400000);

  let bestStreak = 0;
  let runningStreak = 0;
  let previousDate = -2;

  for (const date of dailyWinDates) {
    const currentDate = dateToNumber(date);

    if (currentDate === previousDate + 1) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }

    bestStreak = Math.max(bestStreak, runningStreak);
    previousDate = currentDate;
  }

  const today = new Date().toISOString().slice(0, 10);
  const todayNumber = dateToNumber(today);
  const latestNumber = dateToNumber(
    dailyWinDates[dailyWinDates.length - 1]
  );

  let currentStreak = 0;

  if (latestNumber === todayNumber || latestNumber === todayNumber - 1) {
    currentStreak = 1;

    for (let i = dailyWinDates.length - 1; i > 0; i--) {
      const current = dateToNumber(dailyWinDates[i]);
      const previous = dateToNumber(dailyWinDates[i - 1]);

      if (current - previous === 1) {
        currentStreak += 1;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak,
    bestStreak,
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username: rawUsername } = await params;
    const username = decodeURIComponent(rawUsername).trim().replace(/^@/, "");

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return NextResponse.json(
        { error: "Invalid username." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const viewer = await getCurrentUser();

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select(
        "id, username, display_name, avatar_url, created_at, is_public"
      )
      .ilike("username", username)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    if (!profile) {
      return NextResponse.json(
        { error: "Player not found." },
        { status: 404 }
      );
    }

    const isOwner = viewer?.id === profile.id;

    // Private profiles are visible only to their owner.
    if (!profile.is_public && !isOwner) {
      return NextResponse.json(
        {
          error: "This player's profile is private.",
          isPrivate: true,
        },
        { status: 403 }
      );
    }

    // Count accepted friendships.
    const { data: friendships, error: friendshipError } = await admin
      .from("friendships")
      .select("id")
      .eq("status", "accepted")
      .or(
        `requester_id.eq.${profile.id},addressee_id.eq.${profile.id}`
      );

    if (friendshipError) {
      throw friendshipError;
    }

    let relationship: "self" | "friend" | "pending_sent" | "pending_received" | "none" =
      isOwner ? "self" : "none";

    if (viewer && !isOwner) {
      const { data: friendship, error } = await admin
        .from("friendships")
        .select("requester_id, addressee_id, status")
        .or(
          `and(requester_id.eq.${viewer.id},addressee_id.eq.${profile.id}),and(requester_id.eq.${profile.id},addressee_id.eq.${viewer.id})`
        )
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (friendship?.status === "accepted") {
        relationship = "friend";
      } else if (friendship?.status === "pending") {
        relationship =
          friendship.requester_id === viewer.id
            ? "pending_sent"
            : "pending_received";
      }
    }

    // Retrieve saved game sessions. The answer is never selected.
    const { data: sessions, error: sessionsError } = await admin
      .from("game_sessions")
      .select(
        "mode, puzzle_date, status, guesses, started_at, completed_at"
      )
      .eq("user_id", profile.id)
      .order("started_at", { ascending: false });

    if (sessionsError) {
      throw sessionsError;
    }

    const gameSessions = (sessions ?? []) as GameSession[];

    const wins = gameSessions.filter(
      (session) => session.status === "won"
    ).length;

    const losses = gameSessions.filter(
      (session) => session.status === "lost"
    ).length;

    const active = gameSessions.filter(
      (session) => session.status === "active"
    ).length;

    const dailySessions = gameSessions.filter(
      (session) => session.mode === "daily"
    );

    const practiceSessions = gameSessions.filter(
      (session) => session.mode === "practice"
    );

    const dailyWins = dailySessions.filter(
      (session) => session.status === "won"
    ).length;

    const practiceWins = practiceSessions.filter(
      (session) => session.status === "won"
    ).length;

    const completedSessions = gameSessions.filter(
      (session) => session.status !== "active"
    );

    const totalGuesses = completedSessions.reduce(
      (total, session) => total + (session.guesses?.length ?? 0),
      0
    );

    const streaks = calculateStreaks(gameSessions);

    return NextResponse.json({
      profile: {
        id: profile.id,
        username: profile.username,
        displayName: profile.display_name,
        avatarUrl: profile.avatar_url,
        createdAt: profile.created_at,
        isPublic: profile.is_public,
        friendsCount: friendships?.length ?? 0,
        relationship,
      },
      stats: {
        gamesPlayed: gameSessions.length,
        wins,
        losses,
        active,
        winRate:
          wins + losses > 0
            ? Math.round((wins / (wins + losses)) * 100)
            : 0,
        averageGuesses:
          completedSessions.length > 0
            ? Number((totalGuesses / completedSessions.length).toFixed(1))
            : 0,
        dailyGames: dailySessions.length,
        dailyWins,
        practiceGames: practiceSessions.length,
        practiceWins,
        currentStreak: streaks.currentStreak,
        bestStreak: streaks.bestStreak,
      },
    });
  } catch (error) {
    console.error("Public profile GET error:", error);

    return NextResponse.json(
      { error: "Could not load this player profile." },
      { status: 500 }
    );
  }
}

// PATCH: allow a player to change their own profile visibility.
export async function PATCH(request: NextRequest) {
  try {
    const viewer = await getCurrentUser();

    if (!viewer) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (typeof body.isPublic !== "boolean") {
      return NextResponse.json(
        { error: "A valid profile visibility setting is required." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { error } = await admin
      .from("profiles")
      .update({ is_public: body.isPublic })
      .eq("id", viewer.id);

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      isPublic: body.isPublic,
    });
  } catch (error) {
    console.error("Profile privacy update error:", error);

    return NextResponse.json(
      { error: "Could not update profile privacy." },
      { status: 500 }
    );
  }
}
