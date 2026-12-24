
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ChallengesPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [secretWord, setSecretWord] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [challengeUrl, setChallengeUrl] = useState("");

  async function createChallenge(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setChallengeUrl("");

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const cleanWord = secretWord.trim().toUpperCase();

    if (cleanTitle.length < 3) {
      setMessage("Your challenge title must contain at least 3 characters.");
      return;
    }

    if (!/^[A-Z]{5}$/.test(cleanWord)) {
      setMessage("Your secret word must contain exactly five letters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/challenges", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: cleanTitle,
          description: cleanDescription,
          secretWord: cleanWord,
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        router.push("/login?next=/challenges");
        return;
      }

      if (!response.ok) {
        setMessage(data.message || "Could not create your challenge.");
        return;
      }

      const url = `${window.location.origin}/challenges/${data.challenge.id}`;

      setChallengeUrl(url);
      setMessage("Your challenge has been saved successfully!");

      setTitle("");
      setDescription("");
      setSecretWord("");
    } catch (error) {
      console.error(error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyChallengeLink() {
    if (!challengeUrl) return;

    try {
      await navigator.clipboard.writeText(challengeUrl);
      setMessage("Challenge link copied!");
    } catch {
      setMessage("Unable to copy automatically. Select and copy the link.");
    }
  }

  return (
    <main className="min-h-screen bg-[#080d17] px-5 pb-16 pt-8 text-white sm:px-8">
      <section className="mx-auto max-w-6xl">
        <div className="mb-12 max-w-2xl">
          <Link
            href="/"
            className="mb-7 inline-block text-sm font-semibold text-[#82ff68] transition hover:text-white"
          >
            ← Back to home
          </Link>

          <div className="mb-4 inline-flex rounded-full border border-[#55e84f]/20 bg-[#55e84f]/10 px-4 py-2 text-xs font-bold tracking-[0.2em] text-[#82ff68]">
            ⚔ CUSTOM BATTLES
          </div>

          <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
            Create your
            <span className="block text-[#55e84f]">own challenge.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-[#a9b1c0]">
            Choose a secret five-letter word, challenge your friends, and see
            who can crack it in six attempts.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <form
            onSubmit={createChallenge}
            className="rounded-3xl border border-[#344456] bg-[#101927] p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-8">
              <h2 className="text-2xl font-bold">Challenge details</h2>
              <p className="mt-2 text-sm text-[#a9b1c0]">
                Give your challenge a name and choose its secret word.
              </p>
            </div>

            <label className="mb-2 block text-sm font-semibold text-gray-200">
              Challenge title
            </label>

            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={60}
              minLength={3}
              required
              placeholder="e.g. The Ultimate Word Battle"
              className="mb-6 w-full rounded-xl border border-[#344456] bg-[#090e19] px-4 py-4 text-white outline-none transition placeholder:text-gray-600 focus:border-[#55e84f]"
            />

            <label className="mb-2 block text-sm font-semibold text-gray-200">
              Description
              <span className="ml-2 font-normal text-gray-500">
                Optional
              </span>
            </label>

            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={180}
              rows={3}
              placeholder="Add a little message for your challengers..."
              className="mb-6 w-full resize-none rounded-xl border border-[#344456] bg-[#090e19] px-4 py-4 text-white outline-none transition placeholder:text-gray-600 focus:border-[#55e84f]"
            />

            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-semibold text-gray-200">
                Your secret word
              </label>
              <span className="text-xs text-gray-500">5 LETTERS</span>
            </div>

            <input
              value={secretWord}
              onChange={(event) =>
                setSecretWord(
                  event.target.value
                    .replace(/[^a-zA-Z]/g, "")
                    .slice(0, 5)
                    .toUpperCase()
                )
              }
              maxLength={5}
              minLength={5}
              required
              autoComplete="off"
              placeholder="ENTER WORD"
              className="w-full rounded-xl border border-[#344456] bg-[#090e19] px-4 py-5 text-center text-2xl font-black tracking-[0.5em] text-[#82ff68] outline-none transition placeholder:tracking-[0.2em] placeholder:text-gray-700 focus:border-[#55e84f]"
            />

            <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
              <span>Your secret word stays hidden from players.</span>
              <span>{secretWord.length}/5</span>
            </div>

            <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#a9b1c0]">
                  Attempts allowed
                </span>
                <span className="font-bold text-[#82ff68]">6 attempts</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-8 w-full rounded-xl bg-gradient-to-b from-[#82ff68] to-[#38d943] px-6 py-4 font-black text-[#07140b] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "CREATING CHALLENGE..." : "CREATE MY CHALLENGE →"}
            </button>

            {message && (
              <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-gray-200">
                {message}
              </div>
            )}

            {challengeUrl && (
              <div className="mt-5 rounded-xl border border-[#55e84f]/30 bg-[#55e84f]/5 p-4">
                <p className="mb-3 text-sm font-bold text-[#82ff68]">
                  Your challenge link is ready!
                </p>

                <input
                  readOnly
                  value={challengeUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className="mb-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm text-gray-200"
                />

                <button
                  type="button"
                  onClick={copyChallengeLink}
                  className="w-full rounded-lg bg-[#55e84f] px-4 py-3 text-sm font-bold text-[#07140b] hover:bg-[#82ff68]"
                >
                  COPY CHALLENGE LINK
                </button>
              </div>
            )}
          </form>

          <aside className="h-fit rounded-3xl border border-[#344456] bg-[#101927] p-6 shadow-xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.2em] text-[#82ff68]">
                LIVE PREVIEW
              </span>
              <span className="rounded-full bg-[#55e84f]/10 px-3 py-1 text-xs text-[#82ff68]">
                6 TRIES
              </span>
            </div>

            <h2 className="text-2xl font-black">
              {title.trim() || "Your challenge title"}
            </h2>

            <p className="mt-3 min-h-12 text-sm leading-6 text-[#a9b1c0]">
              {description.trim() ||
                "Your challenge description will appear here."}
            </p>

            <div className="my-8 grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex aspect-square items-center justify-center rounded-lg border border-[#55e84f]/20 bg-[#55e84f]/5 text-xl font-black text-[#82ff68]"
                >
                  ?
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="mb-3 flex items-center gap-3">
                <span className="h-2 w-2 rounded-full bg-[#55e84f]" />
                <span className="text-xs font-bold text-gray-300">
                  CHALLENGE RULES
                </span>
              </div>

              <ul className="space-y-3 text-sm text-[#a9b1c0]">
                <li>• Guess the hidden five-letter word.</li>
                <li>• You have six attempts.</li>
                <li>• Green means the letter is in the correct position.</li>
                <li>• Yellow means the letter is in the wrong position.</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <footer className="mx-auto mt-16 max-w-6xl border-t border-white/10 px-6 py-8 text-center text-xs text-gray-500">
        GUESS THIS WORD · One word. Six tries. Endless competition.
      </footer>
    </main>
  );
}
