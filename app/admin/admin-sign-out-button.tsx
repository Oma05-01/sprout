
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";
import styles from "./admin.module.css";

export function AdminSignOutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setIsPending(true);
    setError("");

    try {
      const result = await authClient.signOut();

      if (result.error) {
        setError("Sign-out failed. Please try again.");
        return;
      }

      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div>
      <button
        className={styles.signOutButton}
        type="button"
        onClick={handleSignOut}
        disabled={isPending}
      >
        {isPending ? "Signing out..." : "Sign out"}
      </button>

      {error && (
        <p className={styles.signOutError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
