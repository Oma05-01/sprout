
import { Suspense, type ReactNode } from "react";
import Link from "next/link";

import { requireAdminSession } from "../../../lib/admin-session";
import { AdminSignOutButton } from "../admin-sign-out-button";
import styles from "../admin.module.css";

async function AuthenticatedStudio({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireAdminSession();

  return (
    <div className={styles.studioShell}>
      <aside className={styles.studioSidebar}>
        <Link href="/admin" className={styles.studioBrand}>
          <span className={styles.brandGlyph}>S</span>
          <span className={styles.brandName}>
            SPROUT <strong>STUDIO</strong>
          </span>
        </Link>

        <p className={styles.sidebarEyebrow}>WORKSPACE</p>

        <nav className={styles.sidebarNav}>
          <Link href="/admin" className={styles.sideLink}>
            Overview
          </Link>

          <Link href="/admin/campaigns" className={styles.sideLink}>
            Campaigns
          </Link>

          <Link href="/admin/brands" className={styles.sideLink}>
            Brands
          </Link>

          {(session.user.role === "owner" || session.user.role === "admin") && (
            <>
              <Link href="/admin/settings" className={styles.sideLink}>
                Configuration
              </Link>
              <Link href="/admin/founder" className={styles.sideLink}>
                Founder portrait
              </Link>
            </>
          )}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.accountDetails}>
            <strong>{session.user.name}</strong>
            <span>{session.user.role ?? "editor"}</span>
          </div>

          <AdminSignOutButton />
        </div>
      </aside>

      <main className={styles.studioMain}>
        <header className={styles.studioTopbar}>
          <span>SPROUT PR / STUDIO</span>
          <span className={styles.topbarEmail}>
            {session.user.email}
          </span>
        </header>

        {children}
      </main>
    </div>
  );
}

export default function StudioLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className={styles.loadingState}>
          Loading Sprout Studio...
        </main>
      }
    >
      <AuthenticatedStudio>{children}</AuthenticatedStudio>
    </Suspense>
  );
}
