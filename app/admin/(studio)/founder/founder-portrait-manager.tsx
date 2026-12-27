"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { MediaUploader } from "../../components/media-uploader";
import type { CloudinaryMediaAssetFor } from "../../../../lib/cloudinary-upload";
import styles from "./founder.module.css";

type FounderPortraitImage = {
  imageUrl: string | null;
  imagePublicId: string | null;
  imageAsset: CloudinaryMediaAssetFor<"founder"> | null;
  imageAlt: string;
};

type DraftFounderPortraitImage = FounderPortraitImage & {
  localId: string;
};

type ApiFounderPortraitImage = {
  imageUrl: string;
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

const MAX_FOUNDER_PHOTOS = 12;
const DEFAULT_ALT = "Portrait of the Founder and CEO of Sprout PR";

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
  const [images, setImages] = useState<DraftFounderPortraitImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadCount, setUploadCount] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const localIdCounter = useRef(0);

  const isMediaUploading = uploadCount > 0;
  const hasIncompleteImage = images.some(
    (image) => !image.imageUrl || !image.imageAlt.trim(),
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadPortraits() {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch("/api/admin/founder-portrait", {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await readResponse<{ images: ApiFounderPortraitImage[] }>(response);
        setImages(
          data.images.map((image, index) => ({
            ...image,
            localId: `stored-${index}-${image.imagePublicId ?? "legacy"}`,
          })),
        );
        setHasLoaded(true);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load founder photos.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadPortraits();
    return () => controller.abort();
  }, [loadAttempt]);

  function addPhoto() {
    if (images.length >= MAX_FOUNDER_PHOTOS || isSaving || isMediaUploading) return;

    localIdCounter.current += 1;
    setImages((current) => [
      ...current,
      {
        localId: `draft-${localIdCounter.current}`,
        imageUrl: null,
        imagePublicId: null,
        imageAsset: null,
        imageAlt: DEFAULT_ALT,
      },
    ]);
    setMessage("");
    setError("");
  }

  function updateImage(
    localId: string,
    asset: CloudinaryMediaAssetFor<"founder"> | null,
  ) {
    if (!asset) {
      setImages((current) => current.filter((image) => image.localId !== localId));
    } else {
      setImages((current) =>
        current.map((image) =>
          image.localId === localId
            ? {
                ...image,
                imageUrl: asset.secureUrl,
                imagePublicId: asset.publicId,
                imageAsset: asset,
              }
            : image,
        ),
      );
    }
    setMessage("");
    setError("");
  }

  function updateAlt(localId: string, imageAlt: string) {
    setImages((current) =>
      current.map((image) =>
        image.localId === localId ? { ...image, imageAlt } : image,
      ),
    );
    setMessage("");
  }

  function removeDraft(localId: string) {
    setImages((current) => current.filter((image) => image.localId !== localId));
    setMessage("");
    setError("");
  }

  function movePhoto(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    setImages((current) => {
      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
    setMessage("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isMediaUploading) {
      setError("Wait for all image uploads to finish before saving.");
      return;
    }

    if (hasIncompleteImage) {
      setError("Finish uploading each photo or remove its empty upload card before saving.");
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
        body: JSON.stringify({
          images: images.map((image) => ({
            imageUrl: image.imageUrl,
            imagePublicId: image.imagePublicId,
            imageAsset: image.imageAsset,
            imageAlt: image.imageAlt,
          })),
        }),
      });

      const saved = await readResponse<{ images: ApiFounderPortraitImage[] }>(response);
      setImages(
        saved.images.map((image, index) => ({
          ...image,
          localId: `saved-${index}-${image.imagePublicId ?? "legacy"}`,
        })),
      );
      setMessage("Founder photos saved. The public About page cache has been refreshed.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save founder photos.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className={styles.manager}>
      <div className={styles.intro}>
        <p>
          Manage the photos shown in the founder section of the public About page.
          Uploads are verified with Cloudinary; your changes become public only after saving.
          The first photo in this list is shown first.
        </p>
      </div>

      {isLoading ? (
        <div className={styles.loading}>Loading founder photos...</div>
      ) : !hasLoaded ? (
        <div className={styles.loading}>
          <p>{error || "Founder photos could not be loaded."}</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={() => setLoadAttempt((current) => current + 1)}
          >
            Try loading again
          </button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={handleSave}>
          <div className={styles.galleryHeader}>
            <div>
              <h2>Founder photo gallery</h2>
              <p>{images.length} of {MAX_FOUNDER_PHOTOS} photos</p>
            </div>
            <button
              type="button"
              className={styles.addButton}
              onClick={addPhoto}
              disabled={isSaving || isMediaUploading || images.length >= MAX_FOUNDER_PHOTOS}
            >
              Add photo
            </button>
          </div>

          {images.length === 0 ? (
            <div className={styles.emptyGallery}>
              <strong>No founder photos added yet.</strong>
              <span>Add the first photo to replace the current placeholder on the About page.</span>
            </div>
          ) : (
            <div className={styles.photoList}>
              {images.map((image, index) => (
                <section className={styles.photoCard} key={image.localId}>
                  <div className={styles.photoCardHeader}>
                    <div>
                      <strong>Photo {index + 1}</strong>
                      <span>{image.imageUrl ? "Ready to publish" : "Upload required"}</span>
                    </div>
                    <div className={styles.orderActions}>
                      <button
                        type="button"
                        onClick={() => movePhoto(index, -1)}
                        disabled={isSaving || isMediaUploading || index === 0}
                        aria-label={`Move photo ${index + 1} up`}
                      >
                        Move up
                      </button>
                      <button
                        type="button"
                        onClick={() => movePhoto(index, 1)}
                        disabled={isSaving || isMediaUploading || index === images.length - 1}
                        aria-label={`Move photo ${index + 1} down`}
                      >
                        Move down
                      </button>
                      {!image.imageUrl && (
                        <button
                          type="button"
                          onClick={() => removeDraft(image.localId)}
                          disabled={isSaving || isMediaUploading}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <MediaUploader
                    purpose="founder"
                    label={`Founder photo ${index + 1}`}
                    description="Upload a clear, high-quality portrait. JPEG, PNG, WebP and AVIF are supported."
                    value={image.imageUrl}
                    publicId={image.imagePublicId}
                    alt={image.imageAlt}
                    aspect="portrait"
                    onChange={(asset) => updateImage(image.localId, asset)}
                    disabled={isSaving}
                    onUploadingChange={(uploading) =>
                      setUploadCount((current) => Math.max(0, current + (uploading ? 1 : -1)))
                    }
                  />

                  <label className={styles.field}>
                    <span>Image description (alt text)</span>
                    <input
                      value={image.imageAlt}
                      onChange={(event) => updateAlt(image.localId, event.target.value)}
                      maxLength={240}
                      required
                      disabled={isSaving}
                    />
                    <small>Describe what is visibly shown in this particular photo.</small>
                  </label>
                </section>
              ))}
            </div>
          )}

          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.success} role="status">{message}</p>}

          <div className={styles.footer}>
            <p>
              Changes are not public until you save. Removing a photo here removes it from
              the gallery but does not delete its original Cloudinary asset.
              {hasIncompleteImage ? " Finish or remove empty upload cards before saving." : ""}
            </p>
            <button
              type="submit"
              disabled={isSaving || isMediaUploading || hasIncompleteImage}
            >
              {isSaving ? "Saving..." : "Save founder photos"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
