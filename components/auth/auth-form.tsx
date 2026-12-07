"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  ArrowRight,
  Box,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
} from "lucide-react";
import {
  HeadquartersBuilding,
  headquartersPresets,
} from "@/components/agent-city";
import styles from "./auth.module.css";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignUp = mode === "sign-up";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isNight, setIsNight] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const endpoint = isSignUp ? "/api/auth/sign-up" : "/api/auth/sign-in";
      const payload = isSignUp
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setError(data?.error || "Authentication failed. Please try again.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.shell} data-theme={isNight ? "night" : "day"}>
      <section className={styles.leftColumn}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandIcon} aria-hidden="true">
            <Box size={16} />
          </span>
          <span className={styles.brandName}>Creator City</span>
        </Link>

        <div className={styles.formContainer}>
          <div className={styles.eyebrowPill}>
            {isSignUp ? "Claim your plot" : "Welcome back"}
          </div>

          <h1 className={styles.heading}>
            {isSignUp ? "Build your " : "Sign in to your "}
            <span className={styles.gradientWord}>city</span>
          </h1>
          <p className={styles.subtitle}>
            {isSignUp
              ? "Set up your headquarters and launch your AI agent team."
              : "Your agents have been busy. Let’s see what they made."}
          </p>

          <a href="/api/auth/google" className={styles.googleButton}>
            <GoogleIcon />
            <span>Continue with Google</span>
          </a>

          <div className={styles.divider}>
            <div className={styles.dividerLine} />
            <span className={styles.dividerText}>or use email</span>
            <div className={styles.dividerLine} />
          </div>

          {error && (
            <div role="alert" className={styles.alert}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            {isSignUp && (
              <div className={styles.field}>
                <label htmlFor="auth-name" className={styles.label}>
                  Full name
                </label>
                <div className={styles.inputWrap}>
                  <User className={styles.inputIcon} aria-hidden="true" />
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className={styles.input}
                  />
                </div>
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="auth-email" className={styles.label}>
                Email
              </label>
              <div className={styles.inputWrap}>
                <Mail className={styles.inputIcon} aria-hidden="true" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={styles.input}
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="auth-password" className={styles.label}>
                Password
              </label>
              <div className={styles.inputWrap}>
                <Lock className={styles.inputIcon} aria-hidden="true" />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={styles.input}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={styles.eyeButton}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={styles.submitButton}
            >
              {isSubmitting ? (
                <Loader2 className={styles.inlineSpinner} />
              ) : null}
              <span>{isSignUp ? "Create your city" : "Enter the city"}</span>
              {!isSubmitting && <ArrowRight size={15} aria-hidden="true" />}
            </button>
          </form>

          <p className={styles.switchText}>
            {isSignUp ? (
              <>
                Already have a city?{" "}
                <Link href="/sign-in" className={styles.switchLink}>
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to Creator City?{" "}
                <Link href="/sign-up" className={styles.switchLink}>
                  Claim your plot
                </Link>
              </>
            )}
          </p>
        </div>

        <footer className={styles.leftFooter}>
          Your agents, your city. Built for creators who ship every day.
        </footer>
      </section>

      <aside className={styles.rightColumn}>
        <div className={styles.showcase}>
          <div className={styles.celestialOrb} aria-hidden="true" />

          <div className={styles.showcaseTop}>
            <div className={styles.statusPill}>
              <span>
                {isSignUp
                  ? "Plot ready for construction"
                  : "Your city kept the lights on"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsNight((prev) => !prev)}
              className={styles.themeToggle}
              aria-pressed={isNight}
              aria-label={isNight ? "Switch to day theme" : "Switch to night theme"}
            >
              {isNight ? <Moon size={13} /> : <Sun size={13} />}
              <span>{isNight ? "Night" : "Day"}</span>
            </button>
          </div>

          <div className={styles.showcaseCopy}>
            <h2 className={styles.showcaseTitle}>
              {isSignUp ? (
                <>
                  Claim your HQ and
                  <br />
                  launch your team.
                </>
              ) : (
                <>
                  Your creative team
                  <br />
                  never clocks out.
                </>
              )}
            </h2>
            <p className={styles.showcaseDesc}>
              {isSignUp
                ? "Start with your central headquarters and add specialized AI agent offices as your workflow grows."
                : "Step back into HQ and pick up where your agents left off: research, scripts, voice, edits and publishing."}
            </p>
          </div>

          <div className={styles.cityStage} aria-hidden="true">
            <HeadquartersBuilding
              building={
                isSignUp ? headquartersPresets.crown : headquartersPresets.empire
              }
              night={isNight}
              className={styles.hqPreview}
            />
          </div>
        </div>
      </aside>
    </main>
  );
}
