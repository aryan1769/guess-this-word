
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

type GameSession = {
  user_id: string | null;
  mode: "daily" | "practice";
  puzzle_date: string | null;
  status: "active" | "won" | "lost";
  guesses: string[];
  started_at: string;
};

type PlayerProfile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  is_public: boolean;
};

type PlayerScore = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
  averageGuesses: number;
  score: number;
  rank: number;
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

function getUtcDateString(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get("scope") || "daily";

    const validScopes = ["daily", "weekly", "all", "friends"];

    if (!validScopes.includes(scope)) {
      return NextResponse.json(
        { error: "Invalid leaderboard type." },
        { status: 400 }
      );
    }

    const viewer = await getCurrentUser();

    if (scope === "friends" && !viewer) {
      return NextResponse.json(
        { error: "Please log in to view your friends leaderboard." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    let allowedPlayerIds: string[] | null = null;

    if (scope === "friends" && viewer) {
      const { data: friendships, error: friendshipError } = await admin
        .from("friendships")
        .select("requester_id, addressee_id")
        .eq("status", "accepted")
        .or(
          `requester_id.eq.${viewer.id},addressee_id.eq.${viewer.id}`
        );

      if (friendshipError) {
        throw friendshipError;
      }

      const friendIds = (friendships ?? []).map((friendship) =>
        friendship.requester_id === viewer.id
          ? friendship.addressee_id
          : friendship.requester_id
      );

      allowedPlayerIds = [...new Set([viewer.id, ...friendIds])];
    }

    const today = getUtcDateString(new Date());

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);
    const weeklyStart = getUtcDateString(sevenDaysAgo);

    let sessionsQuery = admin
      .from("game_sessions")
      .select("user_id, mode, puzzle_date, status, guesses, started_at")
      .not("user_id", "is", null)
      .in("status", ["won", "lost"]);

    if (scope === "daily") {
      sessionsQuery = sessionsQuery
        .eq("mode", "daily")
        .eq("puzzle_date", today);
    } else if (scope === "weekly") {
      sessionsQuery = sessionsQuery
        .eq("mode", "daily")
        .gte("puzzle_date", weeklyStart)
        .lte("puzzle_date", today);
    }

    if (allowedPlayerIds) {
      if (allowedPlayerIds.length === 0) {
        return NextResponse.json({
          scope,
          leaderboard: [],
          currentPlayerId: viewer?.id ?? null,
          currentPlayerRank: null,
          message: "No friends found yet.",
        });
      }

      sessionsQuery = sessionsQuery.in("user_id", allowedPlayerIds);
    }

    const { data: sessions, error: sessionsError } =
      await sessionsQuery;

    if (sessionsError) {
      throw sessionsError;
    }

    const gameSessions = (sessions ?? []) as GameSession[];

    const playerIds = [
      ...new Set(
        gameSessions
          .map((session) => session.user_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    if (allowedPlayerIds) {
      for (const id of allowedPlayerIds) {
        if (!playerIds.includes(id)) {
          playerIds.push(id);
        }
      }
    }

    if (playerIds.length === 0) {
      return NextResponse.json({
        scope,
        leaderboard: [],
        currentPlayerId: viewer?.id ?? null,
        currentPlayerRank: null,
        message: "No completed games yet.",
      });
    }

    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id, username, display_name, avatar_url, is_public")
      .in("id", playerIds);

    if (profilesError) {
      throw profilesError;
    }

    const profileMap = new Map<string, PlayerProfile>();

    for (const profile of (profiles ?? []) as PlayerProfile[]) {
      profileMap.set(profile.id, profile);
    }

    const scores: PlayerScore[] = [];

    for (const playerId of playerIds) {
      const profile = profileMap.get(playerId);

      // Private profiles are excluded from public rankings.
      // A player can still see their own entry.
      if (!profile || (!profile.is_public && playerId !== viewer?.id)) {
        continue;
      }

      const playerSessions = gameSessions.filter(
        (session) => session.user_id === playerId
      );

      const wins = playerSessions.filter(
        (session) => session.status === "won"
      ).length;

      const losses = playerSessions.filter(
        (session) => session.status === "lost"
      ).length;

      const gamesPlayed = wins + losses;

      const totalGuesses = playerSessions.reduce(
        (total, session) => total + (session.guesses?.length ?? 0),
        0
      );

      const averageGuesses =
        gamesPlayed > 0
          ? Number((totalGuesses / gamesPlayed).toFixed(1))
          : 0;

      let score = wins;

      if (scope === "daily") {
        // Winning is the primary ranking factor.
        // Fewer guesses break ties.
        score = wins * 100 - totalGuesses;
      } else if (scope === "weekly") {
        // Weekly wins are primary; games played break ties.
        score = wins * 100 + gamesPlayed;
      } else {
        // All-time wins are primary.
        score = wins;
      }

      scores.push({
        id: playerId,
        username: profile.username,
        displayName: profile.display_name,
        avatarUrl: profile.avatar_url,
        gamesPlayed,
        wins,
        losses,
        winRate:
          gamesPlayed > 0
            ? Math.round((wins / gamesPlayed) * 100)
            : 0,
        averageGuesses,
        score,
        rank: 0,
      });
    }

    scores.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return a.username.localeCompare(b.username);
    });

    let previousScore: number | null = null;
    let previousRank = 0;

    scores.forEach((player, index) => {
      if (player.score !== previousScore) {
        previousRank = index + 1;
        previousScore = player.score;
      }

      player.rank = previousRank;
    });

    const currentPlayerRank =
      scores.find((player) => player.id === viewer?.id)?.rank ?? null;

    return NextResponse.json({
      scope,
      leaderboard: scores.slice(0, 100),
      currentPlayerId: viewer?.id ?? null,
      currentPlayerRank,
      message:
        scores.length === 0
          ? "No completed games yet."
          : null,
    });
  } catch (error) {
    console.error("Leaderboard API error:", error);

    return NextResponse.json(
      { error: "Could not load the leaderboard." },
      { status: 500 }
    );
  }
}
