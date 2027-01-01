"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { MEDIA_POLICIES } from "../../../../lib/media-constants";
import {
  uploadCloudinaryImage,
  type CloudinaryMediaAssetFor,
} from "../../../../lib/cloudinary-upload";

import styles from "./campaigns.module.css";

export type UploadedCampaignPhoto = {
  asset: CloudinaryMediaAssetFor<"campaign">;
  fileName: string;
};

type UploadProgress = {
  completed: number;
  total: number;
  currentFile: string;
  currentPercent: number;
};

type UploadSummary = {
  uploaded: number;
  failedNames: string[];
  skippedCount: number;
};

type CampaignFolderUploaderProps = {
  remainingPhotoSlots: number;
  hasCoverImage: boolean;
  disabled?: boolean;
  onUploaded: (photos: UploadedCampaignPhoto[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
};

function formatMegabytes(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(0)} MB`;
}

function getFilePath(file: File) {
  return file.webkitRelativePath || file.name;
}

export function CampaignFolderUploader({
  remainingPhotoSlots,
  hasCoverImage,
  disabled = false,
  onUploaded,
  onUploadingChange,
}: CampaignFolderUploaderProps) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<UploadSummary | null>(null);

  const policy = MEDIA_POLICIES.campaign;
  const accept = policy.allowedMimeTypes.join(",");

  useEffect(() => {
    // Chromium-based browsers and Safari expose directory selection through
    // the non-standard webkitdirectory attribute.
    folderInputRef.current?.setAttribute("webkitdirectory", "");
  }, []);

  async function processFiles(fileList: FileList | File[]) {
    if (disabled || isUploading) return;

    const selectedFiles = Array.from(fileList).filter(
      (file) => file.name !== ".DS_Store" && !file.name.startsWith("._"),
    );
    if (selectedFiles.length === 0) return;

    setError("");
    setSummary(null);

    const imageFiles = selectedFiles.filter((file) => file.type.startsWith("image/"));
    const supportedFiles = imageFiles.filter((file) =>
      policy.allowedMimeTypes.includes(file.type as (typeof policy.allowedMimeTypes)[number]),
    );
    const unsupportedCount = imageFiles.length - supportedFiles.length;
    const invalidSizeFiles = supportedFiles.filter(
      (file) => file.size <= 0 || file.size > policy.maxBytes,
    );
    const validFiles = supportedFiles.filter(
      (file) => file.size > 0 && file.size <= policy.maxBytes,
    );

    const seen = new Set<string>();
    const uniqueFiles = validFiles.filter((file) => {
      const key = `${getFilePath(file)}|${file.size}|${file.lastModified}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const skippedCount =
      selectedFiles.length - imageFiles.length +
      unsupportedCount +
      invalidSizeFiles.length +
      (validFiles.length - uniqueFiles.length);

    if (uniqueFiles.length === 0) {
      setError(
        `No supported images found. Use JPEG, PNG, WebP or AVIF images up to ${formatMegabytes(policy.maxBytes)} each.`,
      );
      return;
    }

    if (uniqueFiles.length > remainingPhotoSlots) {
      setError(
        `This selection contains ${uniqueFiles.length} supported images, but this campaign has room for only ${remainingPhotoSlots} more photo(s). Remove some supporting images or split the folder across campaigns.`,
      );
      return;
    }

    uniqueFiles.sort((a, b) =>
      getFilePath(a).localeCompare(getFilePath(b), undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );

    setIsUploading(true);
    onUploadingChange?.(true);

    const uploaded: UploadedCampaignPhoto[] = [];
    const failedNames: string[] = [];

    try {
      for (let index = 0; index < uniqueFiles.length; index += 1) {
        const file = uniqueFiles[index];

        setProgress({
          completed: index,
          total: uniqueFiles.length,
          currentFile: file.name,
          currentPercent: 0,
        });

        try {
          const asset = await uploadCloudinaryImage(
            file,
            "campaign",
            (currentPercent) => {
              setProgress((current) =>
                current ? { ...current, currentPercent } : current,
              );
            },
          );

          uploaded.push({ asset, fileName: file.name });
        } catch {
          failedNames.push(file.name);
        }

        setProgress({
          completed: index + 1,
          total: uniqueFiles.length,
          currentFile: file.name,
          currentPercent: 0,
        });
      }

      if (uploaded.length > 0) {
        onUploaded(uploaded);
      }

      setSummary({
        uploaded: uploaded.length,
        failedNames,
        skippedCount,
      });
    } finally {
      setIsUploading(false);
      onUploadingChange?.(false);
      setProgress(null);
      if (folderInputRef.current) folderInputRef.current.value = "";
      if (photosInputRef.current) photosInputRef.current.value = "";
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length > 0) void processFiles(files);
  }

  const overallProgress = progress
    ? Math.min(
        100,
        Math.round(
          ((progress.completed + progress.currentPercent / 100) /
            progress.total) *
            100,
        ),
      )
    : 0;

  return (
    <section className={styles.folderUploadPanel} aria-label="Bulk campaign photo upload">
      <div className={styles.folderUploadCopy}>
        <strong>Upload a folder of photos</strong>
        <p>
          Select a folder to upload its supported images together. Sprout uploads
          them one at a time and keeps their filename order.{" "}
          {!hasCoverImage
            ? "The first photo becomes the cover image; the rest become supporting images."
            : "All selected photos are added as supporting images."}
        </p>
      </div>

      <div className={styles.folderUploadActions}>
        <button
          type="button"
          className={styles.folderUploadButton}
          onClick={() => folderInputRef.current?.click()}
          disabled={disabled || isUploading || remainingPhotoSlots <= 0}
        >
          Upload folder
        </button>
        <button
          type="button"
          className={styles.folderUploadSecondary}
          onClick={() => photosInputRef.current?.click()}
          disabled={disabled || isUploading || remainingPhotoSlots <= 0}
        >
          Choose multiple photos
        </button>
      </div>

      <input
        ref={folderInputRef}
        className={styles.hiddenFolderInput}
        type="file"
        accept={accept}
        multiple
        onChange={handleFileChange}
        disabled={disabled || isUploading}
        aria-label="Choose a folder of campaign photos"
      />
      <input
        ref={photosInputRef}
        className={styles.hiddenFolderInput}
        type="file"
        accept={accept}
        multiple
        onChange={handleFileChange}
        disabled={disabled || isUploading}
        aria-label="Choose multiple campaign photos"
      />

      {isUploading && progress && (
        <div className={styles.folderUploadProgress} role="status" aria-live="polite">
          <div className={styles.folderUploadProgressHeading}>
            <span>
              Uploading {Math.min(progress.completed + 1, progress.total)} of{" "}
              {progress.total}: {progress.currentFile}
            </span>
            <strong>{overallProgress}%</strong>
          </div>
          <div
            className={styles.folderUploadProgressTrack}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={overallProgress}
          >
            <span style={{ width: `${overallProgress}%` }} />
          </div>
        </div>
      )}

      {error && <p className={styles.folderUploadError} role="alert">{error}</p>}

      {summary && (
        <div className={styles.folderUploadSummary} role="status" aria-live="polite">
          <p>
            Uploaded {summary.uploaded} of{" "}
            {summary.uploaded + summary.failedNames.length} supported photos.
            {summary.skippedCount > 0 ? ` ${summary.skippedCount} unsupported, oversized or duplicate file(s) skipped.` : ""}
            {summary.failedNames.length > 0 ? ` ${summary.failedNames.length} upload(s) failed.` : ""}
          </p>
          {summary.failedNames.length > 0 && (
            <ul>
              {summary.failedNames.slice(0, 5).map((name) => (
                <li key={name}>{name}</li>
              ))}
              {summary.failedNames.length > 5 && (
                <li>And {summary.failedNames.length - 5} more failed files.</li>
              )}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
