/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import styles from "./campaigns.module.css";
import { MediaUploader } from "../../components/media-uploader";
import { CampaignFolderUploader, type UploadedCampaignPhoto } from "./campaign-folder-uploader";
import type { CloudinaryMediaAsset } from "../../../../lib/db/media-schema";
import {
  CAMPAIGN_CATEGORY_LABELS,
  CAMPAIGN_CATEGORY_OPTIONS,
  getLegacyCampaignCategoryId,
  normalizeCampaignTaxonomy,
  parseMultilineValues,
  type CampaignCategoryId,
  type LegacyCampaignCategoryId,
} from "../../../../lib/campaign-taxonomy";

type CampaignStatus = "draft" | "published" | "archived";
type StatusFilter = CampaignStatus | "all";
type CategoryId = CampaignCategoryId;
type CampaignLayout = "standard" | "wide";
type ConfirmAction = "publish" | "archive" | "restore" | "delete";

interface CampaignGalleryItem {
  imageUrl: string;
  imagePublicId: string;
  imageAsset: CloudinaryMediaAsset;
  imageAlt: string;
  caption?: string;
}

interface Campaign {
  slug: string;
  title: string;
  categoryIds?: CategoryId[];
  categoryId?: LegacyCampaignCategoryId;
  category: string;
  format: string;
  formats?: string[];
  location: string;
  locations?: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAsset?: CloudinaryMediaAsset | null;
  imageAlt: string;
  gallery?: CampaignGalleryItem[];
  layout: CampaignLayout;
  displayOrder: number;
  status: CampaignStatus;
  createdAt: string;
  updatedAt: string;
}

interface CampaignPayload {
  slug?: string;
  title: string;
  categoryIds: CategoryId[];
  categoryId: LegacyCampaignCategoryId;
  category: string;
  format: string;
  formats: string[];
  location: string;
  locations: string[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAsset: CloudinaryMediaAsset | null;
  imageAlt: string;
  gallery: CampaignGalleryItem[];
  layout: CampaignLayout;
  displayOrder: number;
  status?: CampaignStatus;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CampaignDraft {
  slug: string;
  title: string;
  categoryIds: CategoryId[];
  formatsText: string;
  locationsText: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAsset: CloudinaryMediaAsset | null;
  imageAlt: string;
  gallery: CampaignGalleryItem[];
  layout: CampaignLayout;
  displayOrder: number;
}

interface CampaignManagerProps {
  role: string;
}

interface Confirmation {
  action: ConfirmAction;
  campaign: Campaign;
}

const categoryLabels = CAMPAIGN_CATEGORY_LABELS;
const MAX_CAMPAIGN_GALLERY_IMAGES = 100;

function getPhotoFileLabel(fileName: string) {
  const extensionIndex = fileName.lastIndexOf(".");
  const baseName = extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName;
  return baseName.replaceAll("_", " ").replaceAll("-", " ").trim();
}

const emptyDraft: CampaignDraft = {
  slug: "",
  title: "",
  categoryIds: [],
  formatsText: "",
  locationsText: "",
  imageUrl: "",
  imagePublicId: null,
  imageAsset: null,
  imageAlt: "",
  gallery: [],
  layout: "standard",
  displayOrder: 0,
};

function toDraft(campaign: Campaign): CampaignDraft {
  const taxonomy = normalizeCampaignTaxonomy(campaign);

  return {
    slug: campaign.slug,
    title: campaign.title,
    categoryIds: taxonomy.categoryIds,
    formatsText: taxonomy.formats.join("\n"),
    locationsText: taxonomy.locations.join("\n"),
    imageUrl: campaign.imageUrl,
    imagePublicId: campaign.imagePublicId,
    imageAsset: campaign.imageAsset ?? null,
    imageAlt: campaign.imageAlt,
    gallery: campaign.gallery ?? [],
    layout: campaign.layout,
    displayOrder: campaign.displayOrder,
  };
}

async function readApiResponse<T>(response: Response): Promise<T> {
  const result = await response.json();

  if (!response.ok || !result.ok) {
    const issueDetails = result.issues
      ?.map(
        (issue: { field: string; message: string }) =>
          `${issue.field}: ${issue.message}`,
      )
      .join("; ");

    throw new Error(
      issueDetails || result.error || "The campaign request failed.",
    );
  }

  return result as T;
}

function getConfirmationCopy(action: ConfirmAction, campaign: Campaign) {
  switch (action) {
    case "publish":
      return {
        eyebrow: "PUBLISH CAMPAIGN",
        title: "Make this campaign public?",
        description: `"${campaign.title}" will become visible in the public portfolio as soon as it is published.`,
        confirmLabel: "Publish campaign",
        tone: "primary",
      };
    case "archive":
      return {
        eyebrow: "ARCHIVE CAMPAIGN",
        title: "Move this campaign to archive?",
        description: `"${campaign.title}" will be removed from the public portfolio. You can restore it later.`,
        confirmLabel: "Archive campaign",
        tone: "warning",
      };
    case "restore":
      return {
        eyebrow: "RESTORE CAMPAIGN",
        title: "Return this campaign to the portfolio?",
        description: `"${campaign.title}" will be published and visible on the public website again.`,
        confirmLabel: "Restore campaign",
        tone: "primary",
      };
    case "delete":
      return {
        eyebrow: "PERMANENT DELETION",
        title: "Delete this campaign permanently?",
        description: `"${campaign.title}" will be permanently removed from Sprout${campaign.status === "published" ? " and disappear from the public portfolio immediately" : ""}. This cannot be undone. Its uploaded images will remain in Cloudinary and will not be deleted.` ,
        confirmLabel: "Delete permanently",
        tone: "danger",
      };
  }
}

export default function CampaignManager({
  role,
}: CampaignManagerProps) {
  const canPublish = role === "owner" || role === "admin";
  const canDelete = role === "owner" || role === "admin";

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMediaUploading, setIsMediaUploading] = useState(false);
  const [mutatingSlug, setMutatingSlug] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [draft, setDraft] = useState<CampaignDraft>(emptyDraft);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [confirmationError, setConfirmationError] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);

  const canReorder = statusFilter === "all" && searchTerm.length === 0;

  const confirmationCopy = useMemo(
    () =>
      confirmation
        ? getConfirmationCopy(confirmation.action, confirmation.campaign)
        : null,
    [confirmation],
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadCampaigns() {
      setIsLoading(true);
      setLoadError("");

      const params = new URLSearchParams({
        status: statusFilter,
        search: searchTerm,
        page: String(page),
        limit: "20",
      });

      try {
        const response = await fetch(
          `/api/admin/campaigns?${params.toString()}`,
          {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result = await readApiResponse<{
          ok: boolean;
          data: {
            campaigns: Campaign[];
            pagination: Pagination;
          };
        }>(response);

        setCampaigns(result.data.campaigns);
        setPagination(result.data.pagination);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to retrieve campaigns.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadCampaigns();

    return () => controller.abort();
  }, [statusFilter, searchTerm, page, refreshKey]);

  useEffect(() => {
    if (!confirmation) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isConfirming) {
        setConfirmation(null);
        setConfirmationError("");
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [confirmation, isConfirming]);

  function updateDraft<K extends keyof CampaignDraft>(
    field: K,
    value: CampaignDraft[K],
  ) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updateCampaignImage(asset: CloudinaryMediaAsset | null) {
    setFormError("");
    setDraft((current) => ({
      ...current,
      imageUrl: asset?.secureUrl ?? "",
      imagePublicId: asset?.publicId ?? null,
      imageAsset: asset,
    }));
  }

  function addGalleryImage(asset: CloudinaryMediaAsset | null) {
    if (!asset) return;

    if (draft.gallery.some((image) => image.imagePublicId === asset.publicId)) {
      setFormError("That image has already been added to this campaign.");
      return;
    }
    if (draft.gallery.length >= MAX_CAMPAIGN_GALLERY_IMAGES) {
      setFormError(`A campaign can have up to ${MAX_CAMPAIGN_GALLERY_IMAGES} supporting images.`);
      return;
    }

    setFormError("");
    setDraft((current) => ({
      ...current,
      gallery: [
        ...current.gallery,
        {
          imageUrl: asset.secureUrl,
          imagePublicId: asset.publicId,
          imageAsset: asset,
          imageAlt: `${current.title.trim() || "Campaign"} photograph ${current.gallery.length + 2}`,
          caption: "",
        },
      ],
    }));
  }

  function addBulkGalleryImages(photos: UploadedCampaignPhoto[]) {
    if (photos.length === 0) return;

    setFormError("");
    setDraft((current) => {
      let supportingPhotos = photos;
      const coverUpdate: Partial<CampaignDraft> = {};

      // When a new campaign has no cover yet, use the first alphabetically
      // sorted folder photo as its cover and add the remaining photos to the gallery.
      if (!current.imageUrl && supportingPhotos.length > 0) {
        const [coverPhoto, ...remainingPhotos] = supportingPhotos;
        supportingPhotos = remainingPhotos;
        const fileLabel = getPhotoFileLabel(coverPhoto.fileName);
        coverUpdate.imageUrl = coverPhoto.asset.secureUrl;
        coverUpdate.imagePublicId = coverPhoto.asset.publicId;
        coverUpdate.imageAsset = coverPhoto.asset;
        coverUpdate.imageAlt = `${current.title.trim() || "Campaign"} — ${fileLabel || "cover photograph"}`.slice(0, 300);
      }

      const existingIds = new Set(current.gallery.map((image) => image.imagePublicId));
      const additions = supportingPhotos
        .filter((photo) => !existingIds.has(photo.asset.publicId))
        .slice(0, Math.max(0, MAX_CAMPAIGN_GALLERY_IMAGES - current.gallery.length))
        .map((photo, index) => {
          const fileLabel = getPhotoFileLabel(photo.fileName);

          return {
            imageUrl: photo.asset.secureUrl,
            imagePublicId: photo.asset.publicId,
            imageAsset: photo.asset,
            imageAlt: `${current.title.trim() || "Campaign"} — ${fileLabel || `photograph ${current.gallery.length + index + 2}`}`.slice(0, 300),
            caption: "",
          };
        });

      return {
        ...current,
        ...coverUpdate,
        gallery: [...current.gallery, ...additions],
      };
    });
  }

  function updateGalleryImage(
    index: number,
    field: "imageAlt" | "caption",
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      gallery: current.gallery.map((image, imageIndex) =>
        imageIndex === index ? { ...image, [field]: value } : image,
      ),
    }));
  }

  function moveGalleryImage(index: number, direction: "up" | "down") {
    setDraft((current) => {
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= current.gallery.length) return current;

      const gallery = [...current.gallery];
      [gallery[index], gallery[target]] = [gallery[target], gallery[index]];
      return { ...current, gallery };
    });
  }

  function removeGalleryImage(index: number) {
    setDraft((current) => ({
      ...current,
      gallery: current.gallery.filter((_, imageIndex) => imageIndex !== index),
    }));
  }

  function closeForm() {
    setShowForm(false);
    setEditingSlug(null);
    setDraft(emptyDraft);
    setFormError("");
  }

  function openCreateForm() {
    setEditingSlug(null);
    setDraft({
      ...emptyDraft,
      displayOrder: pagination.total,
    });
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(campaign: Campaign) {
    setEditingSlug(campaign.slug);
    setDraft(toDraft(campaign));
    setFormError("");
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchTerm(searchInput.trim());
  }

  function handleStatusChange(value: StatusFilter) {
    setPage(1);
    setStatusFilter(value);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setFormError("");
    setSuccessMessage("");

    if (isMediaUploading) {
      setFormError("Wait for the image upload to finish before saving.");
      return;
    }

    if (!draft.imageUrl.trim()) {
      setFormError("Add a campaign image before saving this record.");
      return;
    }

    if (draft.categoryIds.length === 0) {
      setFormError("Choose at least one portfolio category.");
      return;
    }

    const formats = parseMultilineValues(draft.formatsText);
    const locations = parseMultilineValues(draft.locationsText);

    if (formats.length === 0) {
      setFormError("Add at least one advertising format.");
      return;
    }

    setIsSubmitting(true);

    const payload: CampaignPayload = {
      title: draft.title.trim(),
      categoryIds: draft.categoryIds,
      categoryId: getLegacyCampaignCategoryId(draft.categoryIds[0]),
      category: draft.categoryIds.map((id) => categoryLabels[id]).join(" · "),
      format: formats[0],
      formats,
      location: locations[0] ?? "Location to be confirmed",
      locations,
      imageUrl: draft.imageUrl.trim(),
      imagePublicId: draft.imagePublicId,
      imageAsset: draft.imageAsset,
      imageAlt: draft.imageAlt.trim(),
      gallery: draft.gallery,
      layout: draft.layout,
      displayOrder: Number(draft.displayOrder),
    };

    if (!editingSlug) {
      payload.slug = draft.slug;
      payload.status = "draft";
    }

    try {
      const isEditing = editingSlug !== null;
      const url = isEditing
        ? `/api/admin/campaigns/${encodeURIComponent(editingSlug)}`
        : "/api/admin/campaigns";

      const response = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      await readApiResponse(response);

      const savedTitle = draft.title;
      closeForm();
      setSearchInput("");
      setSearchTerm("");
      setPage(1);
      setStatusFilter(isEditing ? "all" : "draft");
      setSuccessMessage(
        isEditing
          ? `"${savedTitle}" was updated successfully.`
          : `"${savedTitle}" was saved as a draft.`,
      );
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unable to save campaign.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function requestStatusAction(
    campaign: Campaign,
    action: Exclude<ConfirmAction, "delete">,
  ) {
    setConfirmationError("");
    setConfirmation({ campaign, action });
  }

  function requestDelete(campaign: Campaign) {
    setConfirmationError("");
    setConfirmation({ campaign, action: "delete" });
  }

  async function confirmAction() {
    if (!confirmation) {
      return;
    }

    const { campaign, action } = confirmation;
    setIsConfirming(true);
    setConfirmationError("");
    setLoadError("");
    setSuccessMessage("");

    try {
      const isDelete = action === "delete";
      const response = await fetch(
        `/api/admin/campaigns/${encodeURIComponent(campaign.slug)}`,
        {
          method: isDelete ? "DELETE" : "PATCH",
          credentials: "same-origin",
          headers: isDelete
            ? undefined
            : { "Content-Type": "application/json" },
          body: isDelete
            ? undefined
            : JSON.stringify({
                status:
                  action === "publish" || action === "restore"
                    ? "published"
                    : "archived",
              }),
        },
      );

      await readApiResponse(response);

      const messages: Record<ConfirmAction, string> = {
        publish: `"${campaign.title}" is now published.`,
        archive: `"${campaign.title}" has been archived.`,
        restore: `"${campaign.title}" has been restored to the portfolio.`,
        delete: `"${campaign.title}" has been permanently deleted.`,
      };

      setConfirmation(null);
      setSuccessMessage(messages[action]);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setConfirmationError(
        error instanceof Error
          ? error.message
          : "The campaign action could not be completed.",
      );
    } finally {
      setIsConfirming(false);
    }
  }

  async function handleReorder(
    campaign: Campaign,
    direction: "up" | "down",
  ) {
    setMutatingSlug(campaign.slug);
    setSuccessMessage("");
    setLoadError("");

    try {
      const response = await fetch("/api/admin/campaigns/reorder", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: campaign.slug,
          direction,
        }),
      });

      const result = await readApiResponse<{
        ok: boolean;
        data: { moved: boolean; message?: string };
      }>(response);

      setSuccessMessage(
        result.data.moved
          ? `"${campaign.title}" moved ${direction}.`
          : result.data.message ?? "Campaign order is unchanged.",
      );

      if (result.data.moved) {
        setRefreshKey((current) => current + 1);
      }
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to reorder campaign.",
      );
    } finally {
      setMutatingSlug(null);
    }
  }

  return (
    <div className={styles.manager}>
      <div className={styles.toolbar}>
        <form className={styles.searchForm} onSubmit={handleSearch}>
          <input
            className={styles.searchInput}
            type="search"
            placeholder="Search campaigns..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label="Search campaigns"
          />

          <button className={styles.secondaryButton} type="submit">
            Search
          </button>
        </form>

        <div className={styles.toolbarActions}>
          <select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(event) =>
              handleStatusChange(event.target.value as StatusFilter)
            }
            aria-label="Filter campaigns by status"
          >
            <option value="all">All campaigns</option>
            <option value="draft">Drafts</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>

          <button
            className={styles.primaryButton}
            type="button"
            onClick={openCreateForm}
          >
            + New campaign
          </button>
        </div>
      </div>

      {!canReorder && (
        <p className={styles.orderHint}>
          Clear the search and select All campaigns to change the full
          portfolio order.
        </p>
      )}

      {successMessage && (
        <p className={styles.successMessage} role="status">
          {successMessage}
        </p>
      )}

      {showForm && (
        <section className={styles.formPanel}>
          <div className={styles.formHeader}>
            <div>
              <p className={styles.eyebrow}>
                {editingSlug ? "EDIT CONTENT" : "NEW CONTENT"}
              </p>
              <h2>
                {editingSlug ? "Edit campaign" : "Create a campaign"}
              </h2>
              <p>
                {editingSlug
                  ? "Update the campaign information and save your changes."
                  : "New campaigns are saved as drafts."}
              </p>
            </div>
          </div>

          <form className={styles.campaignForm} onSubmit={handleSave}>
            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Campaign title</span>
                <input
                  value={draft.title}
                  onChange={(event) =>
                    updateDraft("title", event.target.value)
                  }
                  placeholder="e.g. A message above the streets"
                  required
                  maxLength={160}
                />
              </label>

              <label className={styles.field}>
                <span>URL slug</span>
                <input
                  value={draft.slug}
                  onChange={(event) =>
                    updateDraft(
                      "slug",
                      event.target.value
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, ""),
                    )
                  }
                  placeholder="e.g. summer-billboard-campaign"
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  required
                  disabled={editingSlug !== null}
                />
                {editingSlug && (
                  <small>
                    Slugs are fixed after creation to preserve the campaign
                    identity.
                  </small>
                )}
              </label>

              <div className={`${styles.fullWidthField} ${styles.taxonomyField}`}>
                <div className={styles.taxonomyHeading}>
                  <span>Portfolio categories</span>
                  <small>Select the advertising placement types that apply. A campaign can appear in more than one filter without being duplicated in All Work.</small>
                </div>
                <div className={styles.categoryOptions}>
                  {CAMPAIGN_CATEGORY_OPTIONS.map((category) => {
                    const checked = draft.categoryIds.includes(category.id);
                    return (
                      <label className={styles.categoryOption} key={category.id}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) => {
                            const next = event.target.checked
                              ? [...draft.categoryIds, category.id]
                              : draft.categoryIds.filter((id) => id !== category.id);
                            updateDraft("categoryIds", next);
                          }}
                        />
                        <span>
                          <strong>{category.label}</strong>
                          <small>{category.description}</small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className={styles.field}>
                <span>Advertising formats</span>
                <textarea
                  rows={3}
                  value={draft.formatsText}
                  onChange={(event) => updateDraft("formatsText", event.target.value)}
                  placeholder={"Billboard placement\nBRT bus branding\nKeke advertising"}
                  required
                />
                <small>Enter the specific execution or placement shown in the photos. For example, static billboard, BRT bus branding or lamp-post banners.</small>
              </label>

              <label className={styles.field}>
                <span>Campaign locations</span>
                <textarea
                  rows={3}
                  value={draft.locationsText}
                  onChange={(event) => updateDraft("locationsText", event.target.value)}
                  placeholder={"Lagos, Nigeria\nAbuja, Nigeria"}
                />
                <small>Optional. Enter one location per line. Leave blank if the campaign location has not been confirmed.</small>
              </label>

              <div className={styles.fullWidthField}>
                <MediaUploader
                  purpose="campaign"
                  label="Cover image"
                  description="This is the primary image shown on the portfolio card and first in the campaign gallery. Images are stored in Sprout's Cloudinary campaign folder."
                  value={draft.imageUrl || null}
                  publicId={draft.imagePublicId}
                  alt={draft.imageAlt || "Campaign image preview"}
                  aspect="landscape"
                  onChange={updateCampaignImage}
                  disabled={isSubmitting || isMediaUploading}
                  canRemove={false}
                  onUploadingChange={setIsMediaUploading}
                />
              </div>

              <label className={styles.field}>
                <span>Cover image description (alt text)</span>
                <input
                  value={draft.imageAlt}
                  onChange={(event) =>
                    updateDraft("imageAlt", event.target.value)
                  }
                  placeholder="Describe what the campaign image shows"
                  required
                />
              </label>

              <div className={`${styles.fullWidthField} ${styles.galleryEditor}`}>
                <div className={styles.galleryEditorHeading}>
                  <div>
                    <h3>Supporting images</h3>
                    <p>
                      Upload a whole folder or select several photos together. Campaigns support one cover image and up to {MAX_CAMPAIGN_GALLERY_IMAGES} supporting images.
                    </p>
                  </div>
                  <span>{draft.gallery.length}/{MAX_CAMPAIGN_GALLERY_IMAGES}</span>
                </div>

                <CampaignFolderUploader
                  remainingPhotoSlots={MAX_CAMPAIGN_GALLERY_IMAGES - draft.gallery.length + (draft.imageUrl ? 0 : 1)}
                  hasCoverImage={Boolean(draft.imageUrl)}
                  disabled={isSubmitting || isMediaUploading}
                  onUploaded={addBulkGalleryImages}
                  onUploadingChange={setIsMediaUploading}
                />

                <MediaUploader
                  purpose="campaign"
                  label="Add supporting image"
                  description="Upload one additional campaign photograph at a time. Each image is verified and stored in Cloudinary."
                  value={null}
                  publicId={null}
                  alt="Supporting campaign photograph"
                  aspect="landscape"
                  onChange={addGalleryImage}
                  disabled={isSubmitting || isMediaUploading || draft.gallery.length >= MAX_CAMPAIGN_GALLERY_IMAGES}
                  canRemove={false}
                  onUploadingChange={setIsMediaUploading}
                />

                {draft.gallery.length > 0 ? (
                  <div className={styles.galleryImageList}>
                    {draft.gallery.map((image, index) => (
                      <article className={styles.galleryImageRow} key={image.imagePublicId}>
                        <div className={styles.galleryImagePreview}>
                          <img src={image.imageUrl} alt="" loading="lazy" />
                          <span>{String(index + 2).padStart(2, "0")}</span>
                        </div>
                        <div className={styles.galleryImageFields}>
                          <label className={styles.field}>
                            <span>Image description (alt text)</span>
                            <input
                              value={image.imageAlt}
                              onChange={(event) => updateGalleryImage(index, "imageAlt", event.target.value)}
                              maxLength={300}
                              required
                            />
                          </label>
                          <label className={styles.field}>
                            <span>Caption (optional)</span>
                            <input
                              value={image.caption ?? ""}
                              onChange={(event) => updateGalleryImage(index, "caption", event.target.value)}
                              placeholder="e.g. Campaign installation along Lekki-Epe Expressway"
                              maxLength={180}
                            />
                          </label>
                          <div className={styles.galleryImageActions}>
                            <button
                              className={styles.orderButton}
                              type="button"
                              onClick={() => moveGalleryImage(index, "up")}
                              disabled={index === 0 || isSubmitting || isMediaUploading}
                              aria-label={`Move supporting image ${index + 1} up`}
                            >↑</button>
                            <button
                              className={styles.orderButton}
                              type="button"
                              onClick={() => moveGalleryImage(index, "down")}
                              disabled={index === draft.gallery.length - 1 || isSubmitting || isMediaUploading}
                              aria-label={`Move supporting image ${index + 1} down`}
                            >↓</button>
                            <button
                              className={styles.dangerButton}
                              type="button"
                              onClick={() => removeGalleryImage(index)}
                              disabled={isSubmitting || isMediaUploading}
                            >Remove from campaign</button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className={styles.galleryEmptyHint}>
                    No supporting images yet. Your cover image will still appear in the portfolio.
                  </p>
                )}
              </div>

              <label className={styles.field}>
                <span>Card layout</span>
                <select
                  value={draft.layout}
                  onChange={(event) =>
                    updateDraft("layout", event.target.value as CampaignLayout)
                  }
                >
                  <option value="standard">Standard</option>
                  <option value="wide">Wide</option>
                </select>
              </label>

              <label className={styles.field}>
                <span>Display order</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={draft.displayOrder}
                  onChange={(event) =>
                    updateDraft("displayOrder", Number(event.target.value))
                  }
                  required
                />
              </label>
            </div>

            {formError && (
              <p className={styles.errorMessage} role="alert">
                {formError}
              </p>
            )}

            <div className={styles.formFooter}>
              <p>
                {editingSlug ? (
                  "Current publication status is unchanged."
                ) : (
                  <>
                    Publication status: <strong>Draft</strong>
                  </>
                )}
              </p>

              <div className={styles.formActions}>
                <button
                  className={styles.secondaryButton}
                  type="button"
                  onClick={closeForm}
                  disabled={isSubmitting || isMediaUploading}
                >
                  Cancel
                </button>
                <button
                  className={styles.primaryButton}
                  type="submit"
                  disabled={isSubmitting || isMediaUploading || !draft.imageUrl.trim()}
                >
                  {isSubmitting
                    ? "Saving..."
                    : editingSlug
                      ? "Save changes"
                      : "Save draft"}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      <div className={styles.listHeading}>
        <div>
          <p className={styles.eyebrow}>PORTFOLIO LIBRARY</p>
          <h2>All campaigns</h2>
        </div>
        <span className={styles.recordCount}>
          {pagination.total} {pagination.total === 1 ? "record" : "records"}
        </span>
      </div>

      {loadError && (
        <p className={styles.errorMessage} role="alert">
          {loadError}
        </p>
      )}

      {isLoading ? (
        <div className={styles.emptyState}>Loading campaigns...</div>
      ) : campaigns.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>No campaigns found.</h3>
          <p>
            Try another search or status filter, or create a new campaign.
          </p>
        </div>
      ) : (
        <div className={styles.campaignList}>
          {campaigns.map((campaign) => {
            const isMutating = mutatingSlug === campaign.slug;
            const isFirst = campaign.displayOrder <= 0;
            const isLast = campaign.displayOrder >= pagination.total - 1;

            return (
              <article className={styles.campaignRow} key={campaign.slug}>
                <div className={styles.campaignOrder}>
                  {String(campaign.displayOrder + 1).padStart(2, "0")}
                </div>

                <div className={styles.campaignThumbnail}>
                  <span className={styles.thumbnailFallback}>No image</span>
                  <img
                    src={campaign.imageUrl}
                    alt=""
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                </div>

                <div className={styles.campaignDetails}>
                  <div className={styles.campaignTitleRow}>
                    <h3>{campaign.title}</h3>
                    <span
                      className={`${styles.status} ${styles[campaign.status]}`}
                    >
                      {campaign.status}
                    </span>
                  </div>

                  <p>
                    {normalizeCampaignTaxonomy(campaign).category} <span>·</span> {normalizeCampaignTaxonomy(campaign).formats.join(" · ")}
                  </p>

                  <span className={styles.campaignSlug}>
                    /{campaign.slug} · {campaign.location} · {1 + (campaign.gallery?.length ?? 0)} {1 + (campaign.gallery?.length ?? 0) === 1 ? "photo" : "photos"}
                  </span>
                </div>

                <div className={styles.campaignLayout}>
                  {campaign.layout === "wide" ? "WIDE" : "STANDARD"}
                </div>

                <div className={styles.rowActions}>
                  <button
                    className={styles.actionButton}
                    type="button"
                    onClick={() => openEditForm(campaign)}
                    disabled={isMutating || isSubmitting || isConfirming}
                  >
                    Edit
                  </button>

                  {canReorder && (
                    <>
                      <button
                        className={styles.orderButton}
                        type="button"
                        aria-label={`Move ${campaign.title} up`}
                        title="Move up"
                        onClick={() => handleReorder(campaign, "up")}
                        disabled={isMutating || isFirst || isConfirming}
                      >
                        ↑
                      </button>
                      <button
                        className={styles.orderButton}
                        type="button"
                        aria-label={`Move ${campaign.title} down`}
                        title="Move down"
                        onClick={() => handleReorder(campaign, "down")}
                        disabled={isMutating || isLast || isConfirming}
                      >
                        ↓
                      </button>
                    </>
                  )}

                  {canPublish && campaign.status === "draft" && (
                    <button
                      className={styles.actionButton}
                      type="button"
                      onClick={() => requestStatusAction(campaign, "publish")}
                      disabled={isMutating || isConfirming}
                    >
                      Publish
                    </button>
                  )}

                  {canPublish && campaign.status === "published" && (
                    <button
                      className={styles.actionButton}
                      type="button"
                      onClick={() => requestStatusAction(campaign, "archive")}
                      disabled={isMutating || isConfirming}
                    >
                      Archive
                    </button>
                  )}

                  {canPublish && campaign.status === "archived" && (
                    <button
                      className={styles.actionButton}
                      type="button"
                      onClick={() => requestStatusAction(campaign, "restore")}
                      disabled={isMutating || isConfirming}
                    >
                      Restore
                    </button>
                  )}

                  {canDelete && (
                    <button
                      className={styles.dangerButton}
                      type="button"
                      onClick={() => requestDelete(campaign)}
                      disabled={isMutating || isConfirming}
                    >
                      Delete
                    </button>
                  )}

                  {isMutating && (
                    <span className={styles.actionPending}>Saving...</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className={styles.pagination}>
        <span>
          Page {pagination.page} of {Math.max(1, pagination.totalPages)}
        </span>

        <div>
          <button
            className={styles.pageButton}
            type="button"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>
          <button
            className={styles.pageButton}
            type="button"
            disabled={page >= pagination.totalPages || isLoading}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {confirmation && confirmationCopy && (
        <div
          className={styles.dialogBackdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isConfirming) {
              setConfirmation(null);
              setConfirmationError("");
            }
          }}
        >
          <section
            className={styles.confirmationDialog}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="campaign-confirm-title"
            aria-describedby="campaign-confirm-description"
          >
            <div
              className={`${styles.dialogIcon} ${
                confirmationCopy.tone === "danger"
                  ? styles.dialogIconDanger
                  : confirmationCopy.tone === "warning"
                    ? styles.dialogIconWarning
                    : styles.dialogIconPrimary
              }`}
              aria-hidden="true"
            >
              {confirmation.action === "delete"
                ? "!"
                : confirmation.action === "archive"
                  ? "−"
                  : confirmation.action === "restore"
                    ? "↥"
                    : "↗"}
            </div>

            <p className={styles.dialogEyebrow}>
              {confirmationCopy.eyebrow}
            </p>
            <h2 id="campaign-confirm-title">
              {confirmationCopy.title}
            </h2>
            <p
              id="campaign-confirm-description"
              className={styles.dialogDescription}
            >
              {confirmationCopy.description}
            </p>

            <div className={styles.dialogCampaign}>
              <strong>{confirmation.campaign.title}</strong>
              <span>
                {confirmation.campaign.category} ·{" "}
                {confirmation.campaign.location}
              </span>
            </div>

            {confirmationError && (
              <p className={styles.errorMessage} role="alert">
                {confirmationError}
              </p>
            )}

            <div className={styles.dialogActions}>
              <button
                className={styles.secondaryButton}
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  setConfirmationError("");
                }}
                disabled={isConfirming}
              >
                Cancel
              </button>

              <button
                className={
                  confirmationCopy.tone === "danger"
                    ? styles.dialogDangerButton
                    : confirmationCopy.tone === "warning"
                      ? styles.dialogWarningButton
                      : styles.dialogPrimaryButton
                }
                type="button"
                onClick={confirmAction}
                disabled={isConfirming}
              >
                {isConfirming ? "Processing..." : confirmationCopy.confirmLabel}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
