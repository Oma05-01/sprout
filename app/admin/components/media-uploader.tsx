/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

import {
  MEDIA_POLICIES,
  type MediaPurpose,
} from "../../../lib/media-constants";
import {
  uploadCloudinaryImage,
  type CloudinaryMediaAssetFor,
} from "../../../lib/cloudinary-upload";

import styles from "./media-uploader.module.css";

type UploadablePurpose = Extract<MediaPurpose, "campaign" | "brand" | "founder" | "site">;

type MediaUploaderProps<Purpose extends UploadablePurpose> = {
  purpose: Purpose;
  value: string | null;
  publicId?: string | null;
  alt: string;
  label: string;
  description?: string;
  aspect?: "landscape" | "portrait" | "square";
  onChange: (asset: CloudinaryMediaAssetFor<Purpose> | null) => void;
  disabled?: boolean;
  canRemove?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
};

function formatMegabytes(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(0)} MB`;
}

export function MediaUploader<Purpose extends UploadablePurpose>({
  purpose,
  value,
  publicId,
  alt,
  label,
  description,
  aspect = "landscape",
  onChange,
  disabled = false,
  canRemove = true,
  onUploadingChange,
}: MediaUploaderProps<Purpose>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const policy = MEDIA_POLICIES[purpose];
  const accept = policy.allowedMimeTypes.join(",");

  async function processFile(file?: File) {
    if (!file || disabled || isUploading) return;

    setError("");
    setNotice("");
    setProgress(0);
    setIsUploading(true);
    onUploadingChange?.(true);

    try {
      const asset = await uploadCloudinaryImage(
        file,
        purpose,
        setProgress,
      );

      onChange(asset);
      setNotice("Upload verified. Save the record to apply this image.");
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "The image could not be uploaded.",
      );
    } finally {
      setIsUploading(false);
      onUploadingChange?.(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    void processFile(event.currentTarget.files?.[0]);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDragging(false);
    void processFile(event.dataTransfer.files?.[0]);
  }

  function handleRemove() {
    if (disabled || isUploading) return;
    setError("");
    setNotice("Image removed from this draft. Save to apply the change.");
    onChange(null);
  }

  return (
    <section
      className={`${styles.wrapper} ${isDragging ? styles.wrapperDragging : ""}`}
      aria-label={label}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled && !isUploading) setIsDragging(true);
      }}
      onDragLeave={(event) => {
        const relatedTarget = event.relatedTarget;
        if (
          !relatedTarget ||
          !event.currentTarget.contains(relatedTarget as Node)
        ) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <div className={styles.heading}>
        <div>
          <span className={styles.label}>{label}</span>
          <p className={styles.description}>
            {description ?? "Upload a JPEG, PNG, WebP or AVIF image."}
            {value ? " Drop a replacement image here or use Replace image." : " You can also drag a file into this area."}
          </p>
        </div>
        <span className={styles.limit}>
          Max {formatMegabytes(policy.maxBytes)}
        </span>
      </div>

      {value ? (
        <div className={styles.previewRow}>
          <div className={`${styles.preview} ${styles[aspect]}`}>
            <img src={value} alt={alt || "Selected image preview"} />
          </div>
          <div className={styles.previewMeta}>
            <strong>{publicId ? "Cloudinary image" : "Current image"}</strong>
            <span>
              {publicId
                ? publicId
                : "This image is currently stored outside Cloudinary."}
            </span>
            <div className={styles.previewActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => inputRef.current?.click()}
                disabled={disabled || isUploading}
              >
                Replace image
              </button>
              {canRemove && (
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={handleRemove}
                  disabled={disabled || isUploading}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`${styles.dropzone} ${isDragging ? styles.dragging : ""}`}
        >
          <span className={styles.uploadGlyph} aria-hidden="true">
            ↑
          </span>
          <strong>Drop an image here</strong>
          <span>or choose a file from your device</span>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => inputRef.current?.click()}
            disabled={disabled || isUploading}
          >
            Choose image
          </button>
        </div>
      )}

      <input
        ref={inputRef}
        className={styles.fileInput}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        disabled={disabled || isUploading}
        aria-label={`Choose ${label.toLowerCase()}`}
      />

      {isUploading && (
        <div className={styles.progressBlock} role="status" aria-live="polite">
          <div className={styles.progressHeading}>
            <span>Uploading and verifying image</span>
            <strong>{progress}%</strong>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && !error && (
        <p className={styles.notice} role="status">{notice}</p>
      )}
    </section>
  );
}
