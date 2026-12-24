
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setMessage(
        "If an account exists with that email, a password reset link will be sent. Please check your inbox and spam folder."
      );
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
          <Link href="/login" className="auth-back">
            ← Back to login
          </Link>
        </header>

        <section className="auth-content">
          <div className="auth-card">
            <div className="auth-card-heading">
              <span className="auth-eyebrow">ACCOUNT RECOVERY</span>
              <h1>
                Forgot your <span>password?</span>
              </h1>
              <p>
                Enter the email address associated with your account.
                We’ll send you a link to reset your password.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoFocus
                />
              </div>

              {error && (
                <div className="auth-error" role="alert">
                  <span>!</span>
                  {error}
                </div>
              )}

              {message && (
                <div className="auth-success" role="status">
                  <span>✓</span>
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="auth-submit"
              >
                {loading ? "Sending link..." : "Send Reset Link →"}
              </button>
            </form>

            <p className="auth-switch">
              Remember your password?{" "}
              <Link href="/login">Log in</Link>
            </p>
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
            radial-gradient(ellipse at 50% 15%, rgba(65, 255, 55, 0.07), transparent 45%),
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
          background: #0b1220;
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
        }

        .auth-back:hover,
        .auth-switch a:hover {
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
          background: linear-gradient(145deg, #182638, #0d1725);
          box-shadow: 0 22px 60px rgba(0, 0, 0, 0.28);
        }

        .auth-card-heading {
          display: flex;
          align-items: center;
          flex-direction: column;
          text-align: center;
        }

        .auth-eyebrow {
          color: #82ff68;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .auth-card-heading h1 {
          margin: 15px 0 8px;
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
          gap: 17px;
          margin-top: 27px;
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
        }

        .auth-field input:focus {
          border-color: #55e84f;
          box-shadow: 0 0 0 2px rgba(85, 232, 79, 0.08);
        }

        .auth-field input::placeholder {
          color: #778496;
        }

        .auth-error,
        .auth-success {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px;
          border: 1px solid;
          border-radius: 7px;
          font-size: 11px;
          line-height: 1.5;
        }

        .auth-error {
          border-color: rgba(239, 93, 93, 0.25);
          background: rgba(111, 25, 35, 0.2);
          color: #ffb5b5;
        }

        .auth-success {
          border-color: rgba(85, 232, 79, 0.25);
          background: rgba(85, 232, 79, 0.08);
          color: #82ff68;
        }

        .auth-error span,
        .auth-success span {
          flex-shrink: 0;
          font-weight: 800;
        }

        .auth-submit {
          width: 100%;
          min-height: 49px;
          margin-top: 3px;
          border: 1px solid #8dff72;
          border-radius: 8px;
          background: linear-gradient(180deg, #8aff69, #51ed45 48%, #2bd53e);
          color: #07130a;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .auth-submit:hover:not(:disabled) {
          filter: brightness(1.08);
        }

        .auth-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .auth-switch {
          margin: 27px 0 0;
          color: #aab5c4;
          font-size: 11px;
          text-align: center;
        }

        .auth-switch a {
          color: #82ff68;
          font-weight: 800;
          text-decoration: none;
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

          .auth-card-heading h1 {
            font-size: 27px;
          }
        }
      `}</style>
    </main>
  );
}
