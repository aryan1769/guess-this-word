import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";

function ProfileLoading() {
  return (
    <main className="flex min-h-[calc(100vh-76px)] items-center justify-center bg-[#090e19] px-5 text-white">
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#253044] border-t-[#55e84f]" />
        <p className="text-sm text-[#a9b1c0]">Loading your profile...</p>
      </div>
    </main>
  );
}

async function ProfileContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, display_name, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Profile loading error:", error.message);
  }

  const username =
    profile?.username || user.user_metadata?.username || "Player";

  const displayName =
    profile?.display_name || user.user_metadata?.display_name || username;

  const joinedDate = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-CA", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Not available";

  const initial = displayName.trim().charAt(0).toUpperCase() || "P";

  return (
    <main className="min-h-[calc(100vh-76px)] bg-[#090e19] px-5 py-10 text-white sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#55e84f] transition hover:text-[#82ff68]"
        >
          ← Back to GuessThisWord
        </Link>

        <header className="mb-8 mt-8 sm:mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#55e84f]">
            Player account
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            Your Profile
          </h1>
          <p className="mt-2 text-sm text-[#a9b1c0] sm:text-base">
            Your gaming identity starts here.
          </p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-[#344456]/80 bg-[#111a29] shadow-xl shadow-black/20">
          <div className="h-1.5 bg-gradient-to-r from-[#168b35] via-[#55e84f] to-[#82ff68]" />

          <div className="p-6 sm:p-9">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#55e84f]/30 bg-[#55e84f]/10 text-3xl font-black text-[#82ff68] shadow-inner sm:h-24 sm:w-24 sm:text-4xl">
                {initial}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8993a5]">
                  Player
                </p>
                <h2 className="mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {displayName}
                </h2>
                <p className="mt-1 text-sm font-medium text-[#a9b1c0]">
                  @{username}
                </p>
                <p className="mt-3 text-xs text-[#8993a5]">
                  Member since {joinedDate}
                </p>
              </div>
            </div>

            <div className="my-8 border-t border-white/10" />

            <h3 className="mb-5 text-lg font-bold">Account information</h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "Username", value: `@${username}` },
                { label: "Display name", value: displayName },
                { label: "Email address", value: user.email || "Not available" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/5 bg-[#090e19]/70 p-4"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8993a5]">
                    {item.label}
                  </p>
                  <p className="mt-2 break-words text-sm font-semibold text-white">
                    {item.value}
                  </p>
                </div>
              ))}

              <div className="rounded-xl border border-white/5 bg-[#090e19]/70 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8993a5]">
                  Account status
                </p>
                <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#82ff68]">
                  <span className="h-2 w-2 rounded-full bg-[#55e84f]" />
                  Verified account
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#344456]/80 bg-[#111a29] p-6 sm:mt-8 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#55e84f]">
            Your performance
          </p>
          <h2 className="mt-3 text-xl font-extrabold sm:text-2xl">
            Your statistics are coming.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#a9b1c0]">
            We're building your gaming statistics system. Once game
            results are saved to your account, you'll be able to track
            your wins, games played, win percentage and streaks here.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["Games played", "Games won", "Win rate", "Best streak"].map(
              (stat) => (
                <div
                  key={stat}
                  className="rounded-xl border border-white/5 bg-[#090e19]/70 p-4"
                >
                  <p className="text-xs font-medium text-[#8993a5]">{stat}</p>
                  <p className="mt-3 text-2xl font-black text-[#c4ccda]">—</p>
                  <p className="mt-1 text-[10px] font-medium text-[#687386]">
                    Coming soon
                  </p>
                </div>
              )
            )}
          </div>
        </section>

        <footer className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-[#687386]">
          GUESS THIS WORD · One word. Six tries. Endless competition.
        </footer>
      </div>
    </main>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileLoading />}>
      <ProfileContent />
    </Suspense>
  );
}