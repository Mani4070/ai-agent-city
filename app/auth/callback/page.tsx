"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import styles from "@/components/auth/auth.module.css";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!tokenRef.current) {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const searchParams = new URLSearchParams(window.location.search);
      const extracted =
        hashParams.get("token") || searchParams.get("token");

      if (extracted) {
        tokenRef.current = extracted;
        window.history.replaceState(null, "", window.location.pathname);
      }
    }

    const token = tokenRef.current;
    let cancelled = false;
    const controller = new AbortController();

    if (!token) {
      Promise.resolve().then(() => {
        if (!cancelled) {
          setError("Authentication token was not provided.");
        }
      });
      return () => {
        cancelled = true;
      };
    }

    async function completeAuth() {
      try {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          signal: controller.signal,
        });

        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;

        if (!res.ok) {
          if (!cancelled) {
            setError(data?.error || "Unable to verify your session.");
          }
          return;
        }

        if (!cancelled) {
          router.replace("/dashboard");
          router.refresh();
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        if (!cancelled) {
          setError("Network error while completing authentication.");
        }
      }
    }

    completeAuth();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [router]);

  return (
    <main className={styles.callbackPage}>
      <div className={styles.callbackCard}>
        {error ? (
          <>
            <h1 className={styles.callbackTitle}>
              Sign-in could not complete
            </h1>
            <div role="alert" className={styles.alert}>
              {error}
            </div>
            <Link
              href="/sign-in"
              className={styles.submitButton}
              style={{ textDecoration: "none", width: "auto" }}
            >
              Back to Sign In
            </Link>
          </>
        ) : (
          <>
            <Loader2 className={styles.spinner} aria-hidden="true" />
            <p className={styles.callbackText}>Completing sign-in…</p>
          </>
        )}
      </div>
    </main>
  );
}
