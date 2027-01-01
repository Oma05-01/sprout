import { Suspense } from "react";

import { requireAdminSession } from "../../../../lib/admin-session";
import SettingsManager from "./settings-manager";
import styles from "./settings.module.css";

async function SettingsWithSession() {
  const session = await requireAdminSession();
  const roles = String(session.user.role ?? "")
    .split(",")
    .map((role) => role.trim());
  const canManage = roles.some((role) => role === "owner" || role === "admin");

  if (!canManage) {
    return (
      <div className={styles.loading}>
        Website configuration is restricted to owners and administrators.
      </div>
    );
  }

  return <SettingsManager />;
}

export default function SettingsPage() {
  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <p className={styles.eyebrow}>WEBSITE / CONFIGURATION</p>
        <h1 className={styles.title}>Website settings.</h1>
        <p className={styles.description}>
          Manage the homepage hero images, website identity, contact information
          and social links without changing code.
        </p>
      </header>

      <Suspense fallback={<div className={styles.loading}>Loading website settings...</div>}>
        <SettingsWithSession />
      </Suspense>
    </section>
  );
}
