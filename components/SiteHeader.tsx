
"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Player = {
  username: string | null;
  displayName: string | null;
};

function SiteHeaderContent() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadPlayer() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setPlayer(null);
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("username, display_name")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      setPlayer({
        username: profile?.username ?? null,
        displayName:
          profile?.display_name ??
          user.email?.split("@")[0] ??
          "Player",
      });

      setLoading(false);
    }

    loadPlayer();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadPlayer();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setPlayer(null);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  const links = [
    { label: "Play", href: "/daily", highlight: true },
    { label: "Practice", href: "/practice" },
    { label: "Challenges", href: "/challenges" },
    { label: "Friends", href: "/friends" },
    { label: "Leaderboard", href: "/leaderboard" },
    { label: "Word Rush", href: "/word-rush" },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-[100] border-b border-[#344456]/80 bg-[#090e19]/95 shadow-lg shadow-black/20 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[76px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-9">
        <Link
          href="/"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-3"
          aria-label="Guess This Word homepage"
        >
          <Image
            src="/gtw-header-logo.webp"
            alt="Guess This Word logo"
            width={48}
            height={48}
            priority
            className="h-11 w-11 rounded-full object-contain"
          />

          <span className="whitespace-nowrap text-base font-extrabold tracking-tight text-white sm:text-lg">
            GuessThisWord<span className="text-[#55e84f]">.com</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                link.highlight
                  ? "rounded-full bg-gradient-to-b from-[#82ff68] to-[#38d943] px-5 py-2.5 text-xs font-extrabold text-[#07140b] shadow-md shadow-green-500/10 transition hover:brightness-110"
                  : `whitespace-nowrap text-xs font-semibold transition hover:text-[#82ff68] ${
                      pathname === link.href ||
                      pathname.startsWith(`${link.href}/`)
                        ? "text-[#82ff68]"
                        : "text-[#e3e6ec]"
                    }`
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          {loading ? (
            <span className="text-xs text-[#a9b1c0]">Loading...</span>
          ) : player ? (
            <>
              <Link
                href="/profile"
                className="max-w-[130px] truncate text-xs font-semibold text-white transition hover:text-[#82ff68]"
              >
                {player.displayName}
              </Link>

              <button
                onClick={handleLogout}
                className="rounded-lg border border-white/20 px-4 py-2 text-xs font-bold text-white transition hover:border-[#55e84f] hover:text-[#82ff68]"
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-[#8a96a7] px-4 py-2.5 text-xs font-bold text-white transition hover:border-[#55e84f]"
              >
                Log In
              </Link>

              <Link
                href="/signup"
                className="rounded-lg bg-gradient-to-b from-[#82ff68] to-[#38d943] px-4 py-2.5 text-xs font-extrabold text-[#07140b] transition hover:brightness-110"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-[5px] rounded-lg border border-[#344456] bg-[#142033] lg:hidden"
        >
          <span
            className={`h-[2px] w-5 rounded bg-[#55e84f] transition ${
              menuOpen ? "translate-y-[7px] rotate-45" : ""
            }`}
          />
          <span
            className={`h-[2px] w-5 rounded bg-[#55e84f] transition ${
              menuOpen ? "opacity-0" : ""
            }`}
          />
          <span
            className={`h-[2px] w-5 rounded bg-[#55e84f] transition ${
              menuOpen ? "-translate-y-[7px] -rotate-45" : ""
            }`}
          />
        </button>
      </div>

      {menuOpen && (
        <nav className="border-t border-[#344456] bg-[#101a29] px-5 py-3 shadow-xl lg:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={closeMenu}
              className={`block border-b border-white/5 py-3 text-sm font-semibold transition hover:text-[#82ff68] ${
                pathname === link.href ||
                pathname.startsWith(`${link.href}/`)
                  ? "text-[#82ff68]"
                  : "text-[#e3e6ec]"
              }`}
            >
              {link.label}
            </Link>
          ))}

          <div className="flex flex-wrap items-center gap-3 pt-4">
            {loading ? (
              <span className="text-xs text-[#a9b1c0]">Loading...</span>
            ) : player ? (
              <>
                <Link
                  href="/profile"
                  onClick={closeMenu}
                  className="rounded-lg border border-white/20 px-4 py-2 text-xs font-bold text-white"
                >
                  My Profile
                </Link>

                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-white/20 px-4 py-2 text-xs font-bold text-white"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="rounded-lg border border-white/20 px-4 py-2 text-xs font-bold text-white"
                >
                  Log In
                </Link>

                <Link
                  href="/signup"
                  onClick={closeMenu}
                  className="rounded-lg bg-[#55e84f] px-4 py-2 text-xs font-extrabold text-[#07140b]"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export default function SiteHeader() {
  return (
    <Suspense
      fallback={
        <header className="fixed inset-x-0 top-0 z-[100] min-h-[76px] border-b border-[#344456]/80 bg-[#090e19]/95" />
      }
    >
      <SiteHeaderContent />
    </Suspense>
  );
}
