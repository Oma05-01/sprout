
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../../lib/auth-client";
import styles from "../admin.module.css";

export function AdminLoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setIsPending(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError("Those sign-in details could not be verified.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach the sign-in service. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form className={styles.loginForm} onSubmit={handleSubmit}>
      <div className={styles.formField}>
        <label className={styles.formLabel} htmlFor="admin-email">
          Email address
        </label>

        <input
          className={styles.formInput}
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={isPending}
        />
      </div>

      <div className={styles.formField}>
        <label className={styles.formLabel} htmlFor="admin-password">
          Password
        </label>

        <input
          className={styles.formInput}
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          disabled={isPending}
        />
      </div>

      {error && (
        <p className={styles.loginError} role="alert">
          {error}
        </p>
      )}

      <button
        className={styles.loginButton}
        type="submit"
        disabled={isPending}
      >
        {isPending ? "Signing in..." : "Sign in to Studio"}
      </button>
    </form>
  );
}
