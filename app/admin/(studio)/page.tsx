
import Link from "next/link";
import styles from "../admin.module.css";

export default function AdminDashboardPage() {
  return (
    <section className={styles.dashboardContent}>
      <p className={styles.pageEyebrow}>OVERVIEW</p>

      <h1 className={styles.pageTitle}>Your workspace is ready.</h1>

      <p className={styles.pageIntro}>
        The Sprout Studio authentication system is connected.
        Your website content is safely stored in MongoDB Atlas.
      </p>

      <div className={styles.moduleGrid}>
        <article className={styles.moduleCard}>
          <span className={styles.moduleIndex}>CONTENT</span>
          <h2>Campaigns & brands</h2>
          <p>
            Manage portfolio campaigns, client brands, images and
            publication status.
          </p>
          <span className={styles.moduleStatus}>NEXT DEVELOPMENT MILESTONE</span>
        </article>

        <article className={styles.moduleCard}>
          <span className={styles.moduleIndex}>OPERATIONS</span>
          <h2>Applications</h2>
          <p>
            Review career and collaboration submissions through a
            private management interface.
          </p>
          <span className={styles.moduleStatus}>PLANNED</span>
        </article>

        <article className={styles.moduleCard}>
          <span className={styles.moduleIndex}>CONFIGURATION</span>
          <h2>Website settings</h2>
          <p>
            Manage Sprout&apos;s contact information, social links, site identity
            and homepage imagery.
          </p>
          <Link href="/admin/settings">Open website settings</Link>
          <span className={styles.moduleStatus}>AVAILABLE</span>
        </article>
      </div>

      <div className={styles.connectionNote}>
        <span className={styles.connectionDot} />
        MongoDB Atlas connected · Authentication active
      </div>
    </section>
  );
}
