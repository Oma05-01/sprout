
import Link from "next/link";
import { AdminLoginForm } from "./login-form";
import styles from "../admin.module.css";

export default function AdminLoginPage() {
  return (
    <main className={styles.loginPage}>
      <section className={styles.loginCard}>
        <Link href="/" className={styles.brandLink}>
          <span className={styles.brandGlyph}>S</span>
          <span className={styles.brandName}>
            SPROUT <strong>STUDIO</strong>
          </span>
        </Link>

        <p className={styles.loginEyebrow}>PRIVATE WORKSPACE</p>

        <h1 className={styles.loginTitle}>Welcome back.</h1>

        <p className={styles.loginDescription}>
          Sign in to manage Sprout PR&apos;s website content and operations.
        </p>

        <AdminLoginForm />

        <p className={styles.loginFootnote}>
          Access is restricted to authorised Sprout Studio accounts.
        </p>
      </section>

      <Link href="/" className={styles.backToSite}>
        ← Back to Sprout PR
      </Link>
    </main>
  );
}
