
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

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

export async function GET() {
  try {
    // Verify the logged-in user.
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please log in to view your dashboard." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    // Only retrieve challenges belonging to this creator.
    const { data: challenges, error: challengeError } = await admin
      .from("custom_challenges")
      .select("id, title, description, created_at, is_active, expires_at")
      .eq("creator_id", user.id)
      .order("created_at", { ascending: false });

    if (challengeError) {
      console.error("Challenge dashboard error:", challengeError);
      return NextResponse.json(
        { error: "Could not load your challenges." },
        { status: 500 }
      );
    }

    const challengeList = challenges ?? [];
    const challengeIds = challengeList.map((challenge) => challenge.id);

    if (challengeIds.length === 0) {
      return NextResponse.json({
        challenges: [],
        totals: {
          challenges: 0,
          attempts: 0,
          wins: 0,
          losses: 0,
          active: 0,
          winRate: 0,
          averageGuesses: 0,
        },
      });
    }

    // Retrieve attempts only for the creator's challenges.
    const { data: attempts, error: attemptsError } = await admin
      .from("challenge_attempts")
      .select(
        "id, challenge_id, player_user_id, guesses, status, started_at, completed_at"
      )
      .in("challenge_id", challengeIds)
      .order("started_at", { ascending: false });

    if (attemptsError) {
      console.error("Challenge attempts error:", attemptsError);
      return NextResponse.json(
        { error: "Could not load challenge results." },
        { status: 500 }
      );
    }

    const attemptList = attempts ?? [];

    // Retrieve public profile names for registered players.
    const playerIds = [
      ...new Set(
        attemptList
          .map((attempt) => attempt.player_user_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    let profiles: { id: string; username: string; display_name: string | null }[] =
      [];

    if (playerIds.length > 0) {
      const { data: profileData, error: profileError } = await admin
        .from("profiles")
        .select("id, username, display_name")
        .in("id", playerIds);

      if (profileError) {
        console.error("Profile lookup error:", profileError);
      } else {
        profiles = profileData ?? [];
      }
    }

    const profileMap = new Map(
      profiles.map((profile) => [profile.id, profile])
    );

    const challengesWithAnalytics = challengeList.map((challenge) => {
      const challengeAttempts = attemptList.filter(
        (attempt) => attempt.challenge_id === challenge.id
      );

      const wins = challengeAttempts.filter(
        (attempt) => attempt.status === "won"
      ).length;

      const losses = challengeAttempts.filter(
        (attempt) => attempt.status === "lost"
      ).length;

      const active = challengeAttempts.filter(
        (attempt) => attempt.status === "active"
      ).length;

      const completed = challengeAttempts.filter(
        (attempt) => attempt.status !== "active"
      );

      const totalGuesses = completed.reduce(
        (total, attempt) => total + (attempt.guesses?.length ?? 0),
        0
      );

      const players = challengeAttempts.map((attempt) => {
        const profile = attempt.player_user_id
          ? profileMap.get(attempt.player_user_id)
          : null;

        return {
          id: attempt.id,
          player: profile
            ? profile.display_name || profile.username
            : attempt.player_user_id
              ? "Registered player"
              : "Guest player",
          username: profile?.username ?? null,
          status: attempt.status,
          guessesUsed: attempt.guesses?.length ?? 0,
          startedAt: attempt.started_at,
          completedAt: attempt.completed_at,
        };
      });

      return {
        id: challenge.id,
        title: challenge.title,
        description: challenge.description,
        createdAt: challenge.created_at,
        isActive: challenge.is_active,
        expiresAt: challenge.expires_at,
        analytics: {
          attempts: challengeAttempts.length,
          wins,
          losses,
          active,
          winRate:
            wins + losses > 0
              ? Math.round((wins / (wins + losses)) * 100)
              : 0,
          averageGuesses:
            completed.length > 0
              ? Number((totalGuesses / completed.length).toFixed(1))
              : 0,
        },
        players,
      };
    });

    const wins = attemptList.filter(
      (attempt) => attempt.status === "won"
    ).length;

    const losses = attemptList.filter(
      (attempt) => attempt.status === "lost"
    ).length;

    const active = attemptList.filter(
      (attempt) => attempt.status === "active"
    ).length;

    const completed = attemptList.filter(
      (attempt) => attempt.status !== "active"
    );

    const totalGuesses = completed.reduce(
      (total, attempt) => total + (attempt.guesses?.length ?? 0),
      0
    );

    return NextResponse.json({
      challenges: challengesWithAnalytics,
      totals: {
        challenges: challengeList.length,
        attempts: attemptList.length,
        wins,
        losses,
        active,
        winRate:
          wins + losses > 0
            ? Math.round((wins / (wins + losses)) * 100)
            : 0,
        averageGuesses:
          completed.length > 0
            ? Number((totalGuesses / completed.length).toFixed(1))
            : 0,
      },
    });
  } catch (error) {
    console.error("Dashboard API error:", error);

    return NextResponse.json(
      { error: "Something went wrong loading your dashboard." },
      { status: 500 }
    );
  }
}
