"use client";

import { useEffect, useState, type FormEvent } from "react";

import { MediaUploader } from "../../components/media-uploader";
import type { CloudinaryMediaAssetFor } from "../../../../lib/cloudinary-upload";
import styles from "./founder.module.css";

type FounderPortrait = {
  imageUrl: string | null;
  imagePublicId: string | null;
  imageAsset: CloudinaryMediaAssetFor<"founder"> | null;
  imageAlt: string;
};

type ApiResult<T> = {
  ok: boolean;
  data?: T;
  error?: string;
  issues?: Array<{ field: string; message: string }>;
};

const emptyPortrait: FounderPortrait = {
  imageUrl: null,
  imagePublicId: null,
  imageAsset: null,
  imageAlt: "Portrait of the Founder and CEO of Sprout PR",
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

export default function FounderPortraitManager() {
  const [portrait, setPortrait] = useState<FounderPortrait>(emptyPortrait);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isMediaUploading, setIsMediaUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadPortrait() {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch("/api/admin/founder-portrait", {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await readResponse<FounderPortrait>(response);
        setPortrait(data);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load the founder portrait.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadPortrait();
    return () => controller.abort();
  }, []);

  function updateImage(asset: CloudinaryMediaAssetFor<"founder"> | null) {
    setPortrait((current) => ({
      ...current,
      imageUrl: asset?.secureUrl ?? null,
      imagePublicId: asset?.publicId ?? null,
      imageAsset: asset,
    }));
    setMessage("");
    setError("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isMediaUploading) {
      setError("Wait for the image upload to finish before saving.");
      return;
    }

    setIsSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/founder-portrait", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(portrait),
      });

      const saved = await readResponse<FounderPortrait>(response);
      setPortrait(saved);
      setMessage("Founder portrait settings saved. The public page cache has been refreshed.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save founder portrait settings.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className={styles.manager}>
      <div className={styles.intro}>
        <p>
          This image appears in the founder section of the public About page.
          Uploading verifies the file with Cloudinary; saving applies it to the website.
        </p>
      </div>

      {isLoading ? (
        <div className={styles.loading}>Loading founder portrait settings...</div>
      ) : (
        <form className={styles.form} onSubmit={handleSave}>
          <MediaUploader
            purpose="founder"
            label="Founder portrait"
            description="A clear, high-quality portrait works best in this section."
            value={portrait.imageUrl}
            publicId={portrait.imagePublicId}
            alt={portrait.imageAlt}
            aspect="portrait"
            onChange={updateImage}
            disabled={isSaving}
            onUploadingChange={setIsMediaUploading}
          />

          <label className={styles.field}>
            <span>Image description (alt text)</span>
            <input
              value={portrait.imageAlt}
              onChange={(event) =>
                setPortrait((current) => ({
                  ...current,
                  imageAlt: event.target.value,
                }))
              }
              maxLength={240}
              required
              disabled={isSaving}
            />
            <small>
              Describe the visible image clearly for visitors using assistive technology.
            </small>
          </label>

          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.success} role="status">{message}</p>}

          <div className={styles.footer}>
            <p>
              Changes are not public until you save them. Removing the image restores the
              existing monogram placeholder on the About page.
            </p>
            <button type="submit" disabled={isSaving || isMediaUploading || !portrait.imageAlt.trim()}>
              {isSaving ? "Saving..." : "Save portrait settings"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
