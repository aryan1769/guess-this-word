
import Link from "next/link";

export default function Home() {
  return (
    <main className="site-frame">
      <div className="site-shell">
        <section className="hero">
          <div className="hero-content">
            <h1>
              Guess This <span>Word</span>
            </h1>

            <p className="hero-subtitle">
              A daily word puzzle for everyone.
            </p>

            <div className="hero-word" aria-label="Word puzzle example">
              <div className="hero-letter hero-letter-neutral">W</div>
              <div className="hero-letter hero-letter-neutral">O</div>
              <div className="hero-letter hero-letter-yellow">R</div>
              <div className="hero-letter hero-letter-green">D</div>
              <div className="hero-letter hero-letter-neutral">?</div>
            </div>

            <Link href="/daily" className="play-now-button">
              <span className="play-triangle" />
              Play Now
            </Link>
          </div>

          <div className="hero-features">
            <Link href="/daily" className="hero-feature">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <rect x="4" y="7" width="24" height="22" rx="3" />
                <path d="M10 3v8M22 3v8M4 14h24" />
              </svg>
              <strong>Daily Puzzle</strong>
              <span>One new word every day</span>
            </Link>

            <Link href="/practice" className="hero-feature">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M3 16c0-6 4-10 9-10 6 0 8 10 13 10 3 0 4-3 4-5 0-3-2-5-5-5-5 0-7 10-13 10-5 0-8-4-8-8" />
                <path d="M3 16c0 6 4 10 9 10 6 0 8-10 13-10 3 0 4 3 4 5 0 3-2 5-5 5-5 0-7-10-13-10-5 0-8 4-8 8" />
              </svg>
              <strong>Practice Mode</strong>
              <span>Play unlimited games</span>
            </Link>

            <Link href="/challenges" className="hero-feature">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M5 27V17M13 27V10M21 27V5M29 27V2" />
              </svg>
              <strong>Challenges</strong>
              <span>Create and share puzzles</span>
            </Link>

            <Link href="/friends" className="hero-feature">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <circle cx="12" cy="10" r="5" />
                <path d="M3 27v-3a9 9 0 0 1 18 0v3H3Z" />
                <path d="M22 5a5 5 0 0 1 0 10M25 19a8 8 0 0 1 4 7v1h-5" />
              </svg>
              <strong>Friends</strong>
              <span>Connect, compete and compare scores</span>
            </Link>
          </div>

          <div className="hero-wave hero-wave-back" />
          <div className="hero-wave hero-wave-front" />
        </section>

        <footer className="footer">
          <Link href="/" className="brand footer-brand">
            <span className="brand-name">
              GuessThisWord<span>.com</span>
            </span>
          </Link>

          <span>One word. Six tries. Endless competition.</span>

          <span>© 2026 GuessThisWord</span>
        </footer>
      </div>
    </main>
  );
}
