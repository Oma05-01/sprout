import { Suspense } from "react";

import { requireAdminSession } from "../../../../lib/admin-session";
import FounderPortraitManager from "./founder-portrait-manager";
import styles from "./founder.module.css";

async function FounderPortraitWithSession() {
  const session = await requireAdminSession();
  const role = String(session.user.role ?? "editor");
  const canManage = role === "owner" || role === "admin";

  if (!canManage) {
    return (
      <div className={styles.loading}>
        Founder portrait settings are restricted to owners and administrators.
      </div>
    );
  }

  return <FounderPortraitManager />;
}

export default function FounderPage() {
  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>WEBSITE / 02</p>
          <h1 className={styles.title}>Founder portrait.</h1>
          <p className={styles.description}>
            Manage the portrait displayed in the founder section of the About page.
          </p>
        </div>
      </header>

      <Suspense fallback={<div className={styles.loading}>Loading founder workspace...</div>}>
        <FounderPortraitWithSession />
      </Suspense>
    </section>
  );
}
