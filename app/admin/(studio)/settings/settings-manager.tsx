"use client";

import { useEffect, useState, type FormEvent } from "react";

import { MediaUploader } from "../../components/media-uploader";
import type { CloudinaryMediaAssetFor } from "../../../../lib/cloudinary-upload";
import styles from "./settings.module.css";

type HeroMedia = {
  campaignSlug: string | null;
  imageUrl: string | null;
  imagePublicId: string | null;
  imageAsset: CloudinaryMediaAssetFor<"site"> | null;
  imageAlt: string;
  label: string;
};

type SettingsDraft = {
  site: {
    name: string;
    displayName: string;
    descriptor: string;
    tagline: string;
  };
  contact: {
    email: string;
    phoneDisplay: string;
    phoneE164: string;
    whatsappMessage: string;
  };
  social: {
    instagramUrl: string;
    xUrl: string;
  };
  homepageMedia: {
    primary: HeroMedia;
    secondary: HeroMedia;
  };
};

type ApiResult<T> = {
  ok: boolean;
  data?: T;
  error?: string;
  issues?: Array<{ field: string; message: string }>;
};

async function readResponse<T>(response: Response): Promise<T> {
  let result: ApiResult<T>;

  try {
    result = (await response.json()) as ApiResult<T>;
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !result.ok || result.data === undefined) {
    const details = result.issues
      ?.map((issue) => `${issue.field}: ${issue.message}`)
      .join("; ");

    throw new Error(details || result.error || "The request could not be completed.");
  }

  return result.data;
}

export default function SettingsManager() {
  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadCount, setUploadCount] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch("/api/admin/site-settings", {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await readResponse<SettingsDraft>(response);
        setDraft(data);
        setHasLoaded(true);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load website settings.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadSettings();
    return () => controller.abort();
  }, [loadAttempt]);

  function updateMedia(
    slot: "primary" | "secondary",
    asset: CloudinaryMediaAssetFor<"site"> | null,
  ) {
    setDraft((current) => {
      if (!current) return current;
      const previous = current.homepageMedia[slot];

      return {
        ...current,
        homepageMedia: {
          ...current.homepageMedia,
          [slot]: asset
            ? {
                ...previous,
                campaignSlug: null,
                imageUrl: asset.secureUrl,
                imagePublicId: asset.publicId,
                imageAsset: asset,
              }
            : {
                ...previous,
                campaignSlug: null,
                imageUrl: null,
                imagePublicId: null,
                imageAsset: null,
              },
        },
      };
    });
    setMessage("");
    setError("");
  }

  function updateHeroText(
    slot: "primary" | "secondary",
    field: "label" | "imageAlt",
    value: string,
  ) {
    setDraft((current) => {
      if (!current) return current;

      return {
        ...current,
        homepageMedia: {
          ...current.homepageMedia,
          [slot]: {
            ...current.homepageMedia[slot],
            [field]: value,
          },
        },
      };
    });
    setMessage("");
  }

  function updateSiteField(field: keyof SettingsDraft["site"], value: string) {
    setDraft((current) => current
      ? { ...current, site: { ...current.site, [field]: value } }
      : current);
    setMessage("");
  }

  function updateContactField(field: keyof SettingsDraft["contact"], value: string) {
    setDraft((current) => current
      ? { ...current, contact: { ...current.contact, [field]: value } }
      : current);
    setMessage("");
  }

  function updateSocialField(field: keyof SettingsDraft["social"], value: string) {
    setDraft((current) => current
      ? { ...current, social: { ...current.social, [field]: value } }
      : current);
    setMessage("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!draft) return;

    if (uploadCount > 0) {
      setError("Wait for image uploads to finish before saving.");
      return;
    }

    setIsSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/site-settings", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const saved = await readResponse<SettingsDraft>(response);
      setDraft(saved);
      setMessage("Website settings saved. Public content has been refreshed.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save website settings.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <div className={styles.loading}>Loading website settings...</div>;
  }

  if (!hasLoaded || !draft) {
    return (
      <div className={styles.loading}>
        <p>{error || "Website settings could not be loaded."}</p>
        <button
          type="button"
          className={styles.retryButton}
          onClick={() => setLoadAttempt((current) => current + 1)}
        >
          Try loading again
        </button>
      </div>
    );
  }

  const isUploading = uploadCount > 0;

  return (
    <form className={styles.form} onSubmit={handleSave}>
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Homepage imagery</h2>
            <p>
              Manage the two images displayed in the homepage hero. These images are
              independent of Campaigns, so removing a portfolio campaign will not
              remove either homepage image.
            </p>
          </div>
        </div>

        <div className={styles.mediaGrid}>
          {(["primary", "secondary"] as const).map((slot) => {
            const media = draft.homepageMedia[slot];

            return (
              <div className={styles.mediaCard} key={slot}>
                <MediaUploader
                  purpose="site"
                  label={slot === "primary" ? "Homepage image — On the Move" : "Homepage image — Brand Activations"}
                  description="Upload the image used in this homepage hero frame. JPEG, PNG, WebP and AVIF are supported."
                  value={media.imageUrl}
                  publicId={media.imagePublicId}
                  alt={media.imageAlt}
                  aspect="landscape"
                  onChange={(asset) => updateMedia(slot, asset)}
                  disabled={isSaving}
                  onUploadingChange={(uploading) =>
                    setUploadCount((current) => Math.max(0, current + (uploading ? 1 : -1)))
                  }
                />

                <label className={styles.field}>
                  <span>Image label</span>
                  <input
                    value={media.label}
                    onChange={(event) => updateHeroText(slot, "label", event.target.value)}
                    maxLength={80}
                    required
                    disabled={isSaving}
                  />
                </label>

                <label className={styles.field}>
                  <span>Image description (alt text)</span>
                  <input
                    value={media.imageAlt}
                    onChange={(event) => updateHeroText(slot, "imageAlt", event.target.value)}
                    maxLength={240}
                    required
                    disabled={isSaving}
                  />
                  <small>Describe what is actually shown in the image.</small>
                </label>
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Website identity</h2>
            <p>Update the site name and short positioning text used across the website.</p>
          </div>
        </div>

        <div className={styles.fields}>
          <label className={styles.field}>
            <span>Website name</span>
            <input value={draft.site.name} onChange={(event) => updateSiteField("name", event.target.value)} required maxLength={120} disabled={isSaving} />
          </label>
          <label className={styles.field}>
            <span>Display name</span>
            <input value={draft.site.displayName} onChange={(event) => updateSiteField("displayName", event.target.value)} required maxLength={80} disabled={isSaving} />
          </label>
          <label className={styles.field}>
            <span>Website descriptor</span>
            <input value={draft.site.descriptor} onChange={(event) => updateSiteField("descriptor", event.target.value)} required maxLength={180} disabled={isSaving} />
          </label>
          <label className={styles.field}>
            <span>Tagline</span>
            <input value={draft.site.tagline} onChange={(event) => updateSiteField("tagline", event.target.value)} required maxLength={180} disabled={isSaving} />
          </label>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Contact information</h2>
            <p>These details feed the website contact links and WhatsApp enquiry action.</p>
          </div>
        </div>

        <div className={styles.fields}>
          <label className={styles.field}>
            <span>Public email address</span>
            <input type="email" value={draft.contact.email} onChange={(event) => updateContactField("email", event.target.value)} required disabled={isSaving} />
          </label>
          <label className={styles.field}>
            <span>Phone number (display format)</span>
            <input value={draft.contact.phoneDisplay} onChange={(event) => updateContactField("phoneDisplay", event.target.value)} required maxLength={60} disabled={isSaving} />
          </label>
          <label className={styles.field}>
            <span>WhatsApp number (international digits only)</span>
            <input value={draft.contact.phoneE164} onChange={(event) => updateContactField("phoneE164", event.target.value)} required pattern="[0-9]+" maxLength={20} disabled={isSaving} />
          </label>
          <label className={styles.field}>
            <span>WhatsApp pre-filled message</span>
            <textarea value={draft.contact.whatsappMessage} onChange={(event) => updateContactField("whatsappMessage", event.target.value)} required maxLength={500} rows={3} disabled={isSaving} />
          </label>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Social links</h2>
            <p>Update the social destinations used by the website navigation and footer.</p>
          </div>
        </div>

        <div className={styles.fields}>
          <label className={styles.field}>
            <span>Instagram URL</span>
            <input type="url" value={draft.social.instagramUrl} onChange={(event) => updateSocialField("instagramUrl", event.target.value)} required disabled={isSaving} />
          </label>
          <label className={styles.field}>
            <span>X URL</span>
            <input type="url" value={draft.social.xUrl} onChange={(event) => updateSocialField("xUrl", event.target.value)} required disabled={isSaving} />
          </label>
        </div>
      </section>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {message && <p className={styles.success} role="status">{message}</p>}

      <div className={styles.footer}>
        <p>
          Uploads are verified and stored in Cloudinary. Changes go live only after
          you save. Removing an image clears it from the homepage but does not delete
          its Cloudinary asset.
        </p>
        <button type="submit" disabled={isSaving || isUploading}>
          {isSaving ? "Saving settings..." : isUploading ? "Uploading image..." : "Save website settings"}
        </button>
      </div>
    </form>
  );
}
