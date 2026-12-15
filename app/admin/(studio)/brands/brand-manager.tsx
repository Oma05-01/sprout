"use client";

import { useEffect, useState } from "react";
import { Check, ImagePlus } from "lucide-react";

import { MediaUploader } from "../../components/media-uploader";
import type { CloudinaryMediaAssetFor } from "../../../../lib/cloudinary-upload";

import styles from "./brands.module.css";

type BrandLogoAsset = CloudinaryMediaAssetFor<"brand">;

type BrandRecord = {
  slug: string;
  name: string;
  logoUrl: string | null;
  logoPublicId: string | null;
  logoAsset: BrandLogoAsset | null;
  websiteUrl: string | null;
  status: "draft" | "published" | "archived";
  displayOrder: number;
};

type BrandDraft = {
  logoUrl: string | null;
  logoPublicId: string | null;
  logoAsset: BrandLogoAsset | null;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

async function readResponse<T>(response: Response): Promise<T> {
  let payload: ApiResponse<T>;

  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (!response.ok || !payload.ok || payload.data === undefined) {
    throw new Error(payload.error ?? "The brand request failed.");
  }

  return payload.data;
}

function toDraft(brand: BrandRecord): BrandDraft {
  return {
    logoUrl: brand.logoUrl,
    logoPublicId: brand.logoPublicId,
    logoAsset: brand.logoAsset,
  };
}

export default function BrandManager() {
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [drafts, setDrafts] = useState<Record<string, BrandDraft>>({});
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [savingSlug, setSavingSlug] = useState("");
  const [uploadingSlug, setUploadingSlug] = useState("");
  const [savedSlug, setSavedSlug] = useState("");

  useEffect(() => {
    let active = true;

    async function loadBrands() {
      setLoading(true);
      setPageError("");

      try {
        const response = await fetch("/api/admin/brands", {
          credentials: "same-origin",
          cache: "no-store",
        });
        const records = await readResponse<BrandRecord[]>(response);

        if (!active) return;

        setBrands(records);
        setDrafts(Object.fromEntries(
          records.map((brand) => [brand.slug, toDraft(brand)]),
        ));
      } catch (error) {
        if (active) {
          setPageError(
            error instanceof Error
              ? error.message
              : "Unable to load brand records.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadBrands();

    return () => {
      active = false;
    };
  }, []);

  function updateDraft(slug: string, asset: BrandLogoAsset | null) {
    setDrafts((current) => ({
      ...current,
      [slug]: {
        logoUrl: asset?.secureUrl ?? null,
        logoPublicId: asset?.publicId ?? null,
        logoAsset: asset,
      },
    }));
    setSavedSlug("");
  }

  async function saveLogo(brand: BrandRecord) {
    const draft = drafts[brand.slug];
    if (!draft || savingSlug) return;

    setSavingSlug(brand.slug);
    setPageError("");
    setSavedSlug("");

    try {
      const response = await fetch("/api/admin/brands", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: brand.slug,
          logoUrl: draft.logoUrl,
          logoPublicId: draft.logoPublicId,
          logoAsset: draft.logoAsset,
        }),
      });

      const saved = await readResponse<{
        slug: string;
        logoUrl: string | null;
        logoPublicId: string | null;
        logoAsset: BrandLogoAsset | null;
      }>(response);

      setBrands((current) => current.map((item) => item.slug === saved.slug
        ? {
            ...item,
            logoUrl: saved.logoUrl,
            logoPublicId: saved.logoPublicId,
            logoAsset: saved.logoAsset,
          }
        : item));
      setDrafts((current) => ({
        ...current,
        [saved.slug]: {
          logoUrl: saved.logoUrl,
          logoPublicId: saved.logoPublicId,
          logoAsset: saved.logoAsset,
        },
      }));
      setSavedSlug(brand.slug);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to save this logo.",
      );
    } finally {
      setSavingSlug("");
    }
  }

  return (
    <div className={styles.manager}>
      <div className={styles.intro}>
        <span className={styles.eyebrow}>BRAND ASSETS</span>
        <h2>Client logos.</h2>
        <p>
          Upload clean, approved logo files. Transparent PNGs work especially
          well; the public directory preserves each logo&apos;s proportions
          inside a consistent display frame.
        </p>
      </div>

      {pageError && <p className={styles.error} role="alert">{pageError}</p>}
      {loading && <p className={styles.loading}>Loading brand records...</p>}

      {!loading && brands.length === 0 && !pageError && (
        <div className={styles.emptyState}>
          <ImagePlus size={22} />
          <p>No brand records were returned.</p>
        </div>
      )}

      {!loading && brands.length > 0 && (
        <div className={styles.grid}>
          {brands.map((brand) => {
            const draft = drafts[brand.slug] ?? toDraft(brand);

            return (
              <article className={styles.card} key={brand.slug}>
                <header className={styles.cardHeader}>
                  <div>
                    <span className={styles.status}>{brand.status}</span>
                    <h3>{brand.name}</h3>
                  </div>
                  {savedSlug === brand.slug && (
                    <span className={styles.saved} role="status">
                      <Check size={15} /> Saved
                    </span>
                  )}
                </header>

                <>
                  <MediaUploader
                    purpose="brand"
                    value={draft.logoUrl}
                    publicId={draft.logoPublicId}
                    alt={`${brand.name} logo preview`}
                    label={`${brand.name} logo`}
                    description="Use an approved master logo, preferably with a transparent background."
                    aspect="landscape"
                    onChange={(asset) => updateDraft(brand.slug, asset)}
                    onUploadingChange={(uploading) =>
                      setUploadingSlug(uploading ? brand.slug : "")
                    }
                    disabled={
                      savingSlug !== "" ||
                      (uploadingSlug !== "" && uploadingSlug !== brand.slug)
                    }
                  />

                  <button
                    type="button"
                    className={styles.saveButton}
                    onClick={() => void saveLogo(brand)}
                    disabled={savingSlug !== "" || uploadingSlug !== "" || !draft}
                  >
                    {savingSlug === brand.slug ? "Saving..." : "Save logo"}
                  </button>
                </>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
