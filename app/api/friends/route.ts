
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

type Friendship = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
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

async function getProfiles(
  admin: ReturnType<typeof createAdminClient>,
  ids: string[]
) {
  const uniqueIds = [...new Set(ids)];

  if (uniqueIds.length === 0) {
    return [];
  }

  const { data, error } = await admin
    .from("profiles")
    .select("id, username, display_name, avatar_url, created_at")
    .in("id", uniqueIds);

  if (error) {
    throw error;
  }

  return data ?? [];
}

// GET: friend lists, requests, and username search.
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to use the friends system." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const search = request.nextUrl.searchParams
      .get("search")
      ?.trim()
      .replace(/^@/, "");

    // Username search.
    if (search !== undefined && search.length > 0) {
      if (search.length < 2) {
        return NextResponse.json({ results: [] });
      }

      const safeSearch = search.replace(/[%_\\]/g, "");

      const { data, error } = await admin
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .ilike("username", `%${safeSearch}%`)
        .neq("id", user.id)
        .order("username", { ascending: true })
        .limit(20);

      if (error) {
        throw error;
      }

      const { data: relationships, error: relationshipError } = await admin
        .from("friendships")
        .select("requester_id, addressee_id, status")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

      if (relationshipError) {
        throw relationshipError;
      }

      const relationshipMap = new Map<
        string,
        { status: string; direction: "sent" | "received" | "friend" }
      >();

      for (const relationship of relationships ?? []) {
        const otherId =
          relationship.requester_id === user.id
            ? relationship.addressee_id
            : relationship.requester_id;

        let direction: "sent" | "received" | "friend";

        if (relationship.status === "accepted") {
          direction = "friend";
        } else if (relationship.requester_id === user.id) {
          direction = "sent";
        } else {
          direction = "received";
        }

        relationshipMap.set(otherId, {
          status: relationship.status,
          direction,
        });
      }

      return NextResponse.json({
        results: (data ?? []).map((profile) => ({
          ...profile,
          relationship: relationshipMap.get(profile.id) ?? null,
        })),
      });
    }

    // Retrieve the current user's relationships.
    const { data: relationships, error } = await admin
      .from("friendships")
      .select(
        "id, requester_id, addressee_id, status, created_at"
      )
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    const allRelationships = (relationships ?? []) as Friendship[];

    const friendRelationships = allRelationships.filter(
      (item) => item.status === "accepted"
    );

    const incomingRelationships = allRelationships.filter(
      (item) =>
        item.status === "pending" && item.addressee_id === user.id
    );

    const outgoingRelationships = allRelationships.filter(
      (item) =>
        item.status === "pending" && item.requester_id === user.id
    );

    const friendIds = friendRelationships.map((item) =>
      item.requester_id === user.id
        ? item.addressee_id
        : item.requester_id
    );

    const incomingIds = incomingRelationships.map(
      (item) => item.requester_id
    );

    const outgoingIds = outgoingRelationships.map(
      (item) => item.addressee_id
    );

    const profiles = await getProfiles(admin, [
      ...friendIds,
      ...incomingIds,
      ...outgoingIds,
    ]);

    const profileMap = new Map(
      profiles.map((profile) => [profile.id, profile])
    );

    return NextResponse.json({
      friends: friendRelationships.map((item) => ({
        relationshipId: item.id,
        profile: profileMap.get(
          item.requester_id === user.id
            ? item.addressee_id
            : item.requester_id
        ) ?? null,
        createdAt: item.created_at,
      })),
      incoming: incomingRelationships.map((item) => ({
        relationshipId: item.id,
        profile: profileMap.get(item.requester_id) ?? null,
        createdAt: item.created_at,
      })),
      outgoing: outgoingRelationships.map((item) => ({
        relationshipId: item.id,
        profile: profileMap.get(item.addressee_id) ?? null,
        createdAt: item.created_at,
      })),
    });
  } catch (error) {
    console.error("Friends GET API error:", error);

    return NextResponse.json(
      { error: "Could not load your friends information." },
      { status: 500 }
    );
  }
}

// POST: send, accept, decline, or remove a friendship.
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const action = body.action;
    const targetId = body.targetId;

    if (
      typeof targetId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        targetId
      )
    ) {
      return NextResponse.json(
        { error: "A valid player ID is required." },
        { status: 400 }
      );
    }

    if (targetId === user.id) {
      return NextResponse.json(
        { error: "You cannot send a friend request to yourself." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Confirm the target account exists.
    const { data: target, error: targetError } = await admin
      .from("profiles")
      .select("id")
      .eq("id", targetId)
      .maybeSingle();

    if (targetError) {
      throw targetError;
    }

    if (!target) {
      return NextResponse.json(
        { error: "Player not found." },
        { status: 404 }
      );
    }

    // SEND REQUEST
    if (action === "send") {
      const { data: existing, error: existingError } = await admin
        .from("friendships")
        .select("*")
        .or(
          `and(requester_id.eq.${user.id},addressee_id.eq.${targetId}),and(requester_id.eq.${targetId},addressee_id.eq.${user.id})`
        )
        .maybeSingle();

      if (existingError) {
        throw existingError;
      }

      if (existing?.status === "accepted") {
        return NextResponse.json(
          { error: "You are already friends." },
          { status: 409 }
        );
      }

      if (
        existing?.status === "pending" &&
        existing.requester_id === user.id
      ) {
        return NextResponse.json(
          { error: "You have already sent a request to this player." },
          { status: 409 }
        );
      }

      if (
        existing?.status === "pending" &&
        existing.addressee_id === user.id
      ) {
        return NextResponse.json(
          { error: "This player has already sent you a request. Accept it from your incoming requests." },
          { status: 409 }
        );
      }

      if (existing?.status === "declined") {
        const { error } = await admin
          .from("friendships")
          .update({
            requester_id: user.id,
            addressee_id: targetId,
            status: "pending",
          })
          .eq("id", existing.id);

        if (error) {
          throw error;
        }
      } else {
        const { error } = await admin.from("friendships").insert({
          requester_id: user.id,
          addressee_id: targetId,
          status: "pending",
        });

        if (error) {
          throw error;
        }
      }

      return NextResponse.json({
        success: true,
        message: "Friend request sent.",
      });
    }

    // ACCEPT OR DECLINE REQUEST
    if (action === "accept" || action === "decline") {
      const { data: relationship, error } = await admin
        .from("friendships")
        .select("id, requester_id, addressee_id, status")
        .eq("requester_id", targetId)
        .eq("addressee_id", user.id)
        .eq("status", "pending")
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!relationship) {
        return NextResponse.json(
          { error: "Pending friend request not found." },
          { status: 404 }
        );
      }

      if (action === "accept") {
        const { error: updateError } = await admin
          .from("friendships")
          .update({ status: "accepted" })
          .eq("id", relationship.id);

        if (updateError) {
          throw updateError;
        }

        return NextResponse.json({
          success: true,
          message: "Friend request accepted.",
        });
      }

      const { error: updateError } = await admin
        .from("friendships")
        .update({ status: "declined" })
        .eq("id", relationship.id);

      if (updateError) {
        throw updateError;
      }

      return NextResponse.json({
        success: true,
        message: "Friend request declined.",
      });
    }

    // REMOVE FRIEND OR CANCEL OUTGOING REQUEST
    if (action === "remove") {
      const { data: relationship, error } = await admin
        .from("friendships")
        .select("id, requester_id, addressee_id, status")
        .or(
          `and(requester_id.eq.${user.id},addressee_id.eq.${targetId}),and(requester_id.eq.${targetId},addressee_id.eq.${user.id})`
        )
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!relationship) {
        return NextResponse.json(
          { error: "Friend relationship not found." },
          { status: 404 }
        );
      }

      const isFriend = relationship.status === "accepted";
      const isOutgoingRequest =
        relationship.status === "pending" &&
        relationship.requester_id === user.id;

      if (!isFriend && !isOutgoingRequest) {
        return NextResponse.json(
          { error: "You cannot remove this relationship." },
          { status: 403 }
        );
      }

      const { error: deleteError } = await admin
        .from("friendships")
        .delete()
        .eq("id", relationship.id);

      if (deleteError) {
        throw deleteError;
      }

      return NextResponse.json({
        success: true,
        message: isFriend
          ? "Friend removed."
          : "Friend request cancelled.",
      });
    }

    return NextResponse.json(
      { error: "Invalid friends action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Friends POST API error:", error);

    return NextResponse.json(
      { error: "Something went wrong processing your request." },
      { status: 500 }
    );
  }
}
