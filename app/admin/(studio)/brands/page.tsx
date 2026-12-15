import { Suspense } from "react";

import BrandManager from "./brand-manager";
import styles from "./brands.module.css";
import { requireAdminSession } from "../../../../lib/admin-session";

async function BrandManagerWithSession() {
  await requireAdminSession();
  return <BrandManager />;
}

export default function BrandsPage() {
  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <span className={styles.eyebrow}>CONTENT / BRAND ASSETS</span>
        <h1 className={styles.title}>Brands.</h1>
        <p className={styles.description}>
          Keep client logos consistent across the public directory. Upload
          approved assets and save them to the existing brand records.
        </p>
      </header>

      <Suspense fallback={<p className={styles.loading}>Loading brand workspace...</p>}>
        <BrandManagerWithSession />
      </Suspense>
    </section>
  );
}
