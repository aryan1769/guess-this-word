
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(loginError.message);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-frame">
        <header className="auth-header">
          <Link href="/" className="auth-brand">
            GUESS THIS <span>WORD</span>
          </Link>

          <Link href="/" className="auth-back">
            ← Back to home
          </Link>
        </header>

        <section className="auth-content">
          <div className="auth-card">
            <div className="auth-card-heading">
              <Image
                src="/guess-this-word-logo.webp"
                alt="Guess This Word"
                width={220}
                height={220}
                priority
                className="auth-logo"
              />

              <span className="auth-eyebrow">
                WELCOME BACK
              </span>

              <h1>
                Good to see <span>you.</span>
              </h1>

              <p>
                Your next word challenge is waiting.
                Pick up where you left off.
              </p>
            </div>

            <form onSubmit={handleLogin} className="auth-form">
              <div className="auth-field">
                <label htmlFor="email">Email address</label>

                <input
                  id="email"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoFocus
                />
              </div>

              <div className="auth-field">
                <div className="auth-password-label">
                  <label htmlFor="password">Password</label>
                </div>

                <div className="auth-password-wrap">
                  <input
                    id="password"
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? "HIDE" : "SHOW"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="auth-error" role="alert">
                  <span>!</span>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="auth-submit"
              >
                {loading ? (
                  "Logging in..."
                ) : (
                  <>
                    Log In <span>→</span>
                  </>
                )}
              </button>
            </form>

            <div className="auth-divider">
              <span />
              <span>NEW AROUND HERE?</span>
              <span />
            </div>

            <p className="auth-switch">
              Don't have an account?{" "}
              <Link href="/signup">Create an account</Link>
            </p>

            <Link href="/" className="guest-link">
              Continue as a guest <span>→</span>
            </Link>
          </div>

          <div className="auth-bottom-note">
            <span className="auth-bottom-dot" />
            One word. Six tries. Endless competition.
          </div>
        </section>
      </div>

      <style jsx>{`
        .auth-page {
          min-height: 100vh;
          padding: 24px;
          color: #f7f8fb;
          background:
            radial-gradient(
              ellipse at 50% 15%,
              rgba(65, 255, 55, 0.07),
              transparent 45%
            ),
            #090e19;
          font-family: Arial, Helvetica, sans-serif;
        }

        .auth-frame {
          width: min(1240px, 100%);
          min-height: calc(100vh - 48px);
          margin: 0 auto;
          overflow: hidden;
          border: 1px solid #344456;
          border-radius: 17px;
          background:
            radial-gradient(
              ellipse at 50% 45%,
              rgba(26, 48, 67, 0.2),
              transparent 60%
            ),
            #0b1220;
          box-shadow: 0 25px 90px rgba(0, 0, 0, 0.4);
        }

        .auth-header {
          min-height: 82px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 0 32px;
          border-bottom: 1px solid rgba(175, 194, 217, 0.2);
        }

        .auth-brand {
          color: #f5f6f8;
          font-size: 17px;
          font-weight: 900;
          letter-spacing: 1px;
          text-decoration: none;
        }

        .auth-brand span {
          color: #55e84f;
        }

        .auth-back {
          color: #b5bfcc;
          font-size: 12px;
          text-decoration: none;
          transition: color 150ms ease;
        }

        .auth-back:hover {
          color: #82ff68;
        }

        .auth-content {
          min-height: calc(100vh - 140px);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          padding: 45px 20px 35px;
        }

        .auth-card {
          width: min(440px, 100%);
          padding: 32px 37px;
          border: 1px solid #3b4b5d;
          border-radius: 15px;
          background: linear-gradient(
            145deg,
            rgba(24, 38, 56, 0.98),
            rgba(13, 23, 37, 0.98)
          );
          box-shadow:
            0 22px 60px rgba(0, 0, 0, 0.28),
            inset 0 1px 0 rgba(255, 255, 255, 0.035);
        }

        .auth-card-heading {
          display: flex;
          align-items: center;
          flex-direction: column;
          text-align: center;
        }

        .auth-logo {
          width: 175px;
          height: 175px;
          object-fit: contain;
          margin-bottom: 12px;
          filter: drop-shadow(0 0 15px rgba(85, 232, 79, 0.12));
        }

        .auth-eyebrow {
          color: #82ff68;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .auth-card-heading h1 {
          margin: 12px 0 8px;
          color: #f6f7fa;
          font-size: 31px;
          font-weight: 800;
          letter-spacing: -1.3px;
        }

        .auth-card-heading h1 span {
          color: #55e84f;
        }

        .auth-card-heading p {
          max-width: 300px;
          margin: 0;
          color: #aab5c4;
          font-size: 12px;
          line-height: 1.7;
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 19px;
          margin-top: 29px;
        }

        .auth-field {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .auth-field label {
          color: #e1e6ed;
          font-size: 11px;
          font-weight: 700;
        }

        .auth-field input {
          width: 100%;
          height: 47px;
          padding: 0 13px;
          border: 1px solid #46566a;
          border-radius: 7px;
          outline: none;
          background: #0b1422;
          color: #f5f7fa;
          font-size: 12px;
          transition: border-color 150ms ease;
        }

        .auth-field input::placeholder {
          color: #778496;
        }

        .auth-field input:focus {
          border-color: #55e84f;
          box-shadow: 0 0 0 2px rgba(85, 232, 79, 0.08);
        }

        .auth-password-wrap {
          position: relative;
        }

        .auth-password-wrap input {
          padding-right: 62px;
        }

        .password-toggle {
          position: absolute;
          top: 50%;
          right: 12px;
          transform: translateY(-50%);
          border: 0;
          background: transparent;
          color: #82ff68;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.5px;
          cursor: pointer;
        }

        .auth-error {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px;
          border: 1px solid rgba(239, 93, 93, 0.25);
          border-radius: 7px;
          background: rgba(111, 25, 35, 0.2);
          color: #ffb5b5;
          font-size: 11px;
          line-height: 1.5;
        }

        .auth-error span {
          width: 16px;
          height: 16px;
          display: grid;
          flex-shrink: 0;
          place-items: center;
          border-radius: 50%;
          background: #a83240;
          color: white;
          font-size: 10px;
          font-weight: 800;
        }

        .auth-submit {
          width: 100%;
          min-height: 49px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          margin-top: 3px;
          border: 1px solid #8dff72;
          border-radius: 8px;
          background: linear-gradient(
            180deg,
            #8aff69,
            #51ed45 48%,
            #2bd53e
          );
          color: #07130a;
          font-size: 13px;
          font-weight: 800;
          box-shadow: 0 5px 17px rgba(53, 226, 63, 0.15);
          transition: filter 150ms ease;
          cursor: pointer;
        }

        .auth-submit:hover:not(:disabled) {
          filter: brightness(1.08);
        }

        .auth-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .auth-submit span {
          font-size: 18px;
        }

        .auth-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 27px 0 18px;
          color: #8492a3;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.5px;
          white-space: nowrap;
        }

        .auth-divider span:first-child,
        .auth-divider span:last-child {
          height: 1px;
          flex: 1;
          background: rgba(175, 194, 217, 0.17);
        }

        .auth-switch {
          margin: 0;
          color: #aab5c4;
          font-size: 11px;
          text-align: center;
        }

        .auth-switch a {
          color: #82ff68;
          font-weight: 800;
          text-decoration: none;
        }

        .auth-switch a:hover {
          text-decoration: underline;
        }

        .guest-link {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 23px;
          color: #e2e8ee;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        .guest-link span {
          color: #82ff68;
        }

        .guest-link:hover {
          color: #82ff68;
        }

        .auth-bottom-note {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 28px;
          color: #8995a5;
          font-size: 10px;
        }

        .auth-bottom-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #55e84f;
          box-shadow: 0 0 9px rgba(85, 232, 79, 0.6);
        }

        @media (max-width: 600px) {
          .auth-page {
            padding: 8px;
          }

          .auth-frame {
            min-height: calc(100vh - 16px);
            border-radius: 12px;
          }

          .auth-header {
            min-height: 67px;
            padding: 0 15px;
          }

          .auth-brand {
            font-size: 13px;
          }

          .auth-back {
            font-size: 10px;
          }

          .auth-content {
            min-height: calc(100vh - 90px);
            padding: 25px 13px;
          }

          .auth-card {
            padding: 25px 20px;
          }

          .auth-logo {
            width: 145px;
            height: 145px;
          }

          .auth-card-heading h1 {
            font-size: 27px;
          }
        }
      `}</style>
    </main>
  );
}
