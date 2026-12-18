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
          Add client brands, edit their names, slugs and website links, and
          upload approved logos. New records remain drafts until you choose
          to publish them in the content store.
        </p>
      </header>

      <Suspense fallback={<p className={styles.loading}>Loading brand workspace...</p>}>
        <BrandManagerWithSession />
      </Suspense>
    </section>
  );
}
