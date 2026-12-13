
import { Suspense } from "react";

import CampaignManager from "./campaign-manager";
import styles from "./campaigns.module.css";
import { requireAdminSession } from "../../../../lib/admin-session";

async function CampaignManagerWithSession() {
  const session = await requireAdminSession();

  return (
    <CampaignManager role={session.user.role ?? "editor"} />
  );
}

export default function CampaignsPage() {
  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>CONTENT / 01</p>

          <h1 className={styles.title}>Campaigns.</h1>

          <p className={styles.description}>
            Manage the work that gets Sprout&apos;s clients noticed.
            Create campaigns and control what appears in your portfolio.
          </p>
        </div>
      </header>

      <Suspense
        fallback={
          <div className={styles.emptyState}>
            Loading campaign workspace...
          </div>
        }
      >
        <CampaignManagerWithSession />
      </Suspense>
    </section>
  );
}
