"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, ImagePlus, Plus, Save } from "lucide-react";

import { MediaUploader } from "../../components/media-uploader";
import type { CloudinaryMediaAssetFor } from "../../../../lib/cloudinary-upload";

import styles from "./brands.module.css";

type BrandLogoAsset = CloudinaryMediaAssetFor<"brand">;
type BrandStatus = "draft" | "published" | "archived";

type BrandRecord = {
  slug: string;
  name: string;
  logoUrl: string | null;
  logoPublicId: string | null;
  logoAsset: BrandLogoAsset | null;
  websiteUrl: string | null;
  status: BrandStatus;
  displayOrder: number;
};

type BrandDraft = {
  logoUrl: string | null;
  logoPublicId: string | null;
  logoAsset: BrandLogoAsset | null;
};

type BrandDetailsDraft = {
  name: string;
  slug: string;
  websiteUrl: string;
  status: BrandStatus;
};

type CreateBrandDraft = {
  name: string;
  slug: string;
  websiteUrl: string;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
  issues?: Array<{ field: string; message: string }>;
};

async function readResponse<T>(response: Response): Promise<T> {
  let payload: ApiResponse<T>;

  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (!response.ok || !payload.ok || payload.data === undefined) {
    const issue = payload.issues?.[0]?.message;
    throw new Error(issue ?? payload.error ?? "The brand request failed.");
  }

  return payload.data;
}

function toLogoDraft(brand: BrandRecord): BrandDraft {
  return {
    logoUrl: brand.logoUrl,
    logoPublicId: brand.logoPublicId,
    logoAsset: brand.logoAsset,
  };
}

function toDetailsDraft(brand: BrandRecord): BrandDetailsDraft {
  return {
    name: brand.name,
    slug: brand.slug,
    websiteUrl: brand.websiteUrl ?? "",
    status: brand.status,
  };
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

function normalizeWebsiteUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const parsed = new URL(candidate);

  if (!parsed.hostname || !["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Enter a valid website address, such as https://example.com.");
  }

  return parsed.toString();
}

function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function detailsChanged(brand: BrandRecord, draft: BrandDetailsDraft): boolean {
  return brand.name !== draft.name.trim() ||
    brand.slug !== draft.slug.trim() ||
    (brand.websiteUrl ?? "") !== draft.websiteUrl.trim() ||
    brand.status !== draft.status;
}

export default function BrandManager() {
  const [brands, setBrands] = useState<BrandRecord[]>([]);
  const [logoDrafts, setLogoDrafts] = useState<Record<string, BrandDraft>>({});
  const [detailsDrafts, setDetailsDrafts] = useState<Record<string, BrandDetailsDraft>>({});
  const [createDraft, setCreateDraft] = useState<CreateBrandDraft>({
    name: "",
    slug: "",
    websiteUrl: "",
  });
  const [createSlugTouched, setCreateSlugTouched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [pageNotice, setPageNotice] = useState("");
  const [creating, setCreating] = useState(false);
  const [savingDetailsSlug, setSavingDetailsSlug] = useState("");
  const [savingLogoSlug, setSavingLogoSlug] = useState("");
  const [uploadingSlug, setUploadingSlug] = useState("");
  const [savedDetailsSlug, setSavedDetailsSlug] = useState("");
  const [savedLogoSlug, setSavedLogoSlug] = useState("");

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
        setLogoDrafts(Object.fromEntries(
          records.map((brand) => [brand.slug, toLogoDraft(brand)]),
        ));
        setDetailsDrafts(Object.fromEntries(
          records.map((brand) => [brand.slug, toDetailsDraft(brand)]),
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

  function updateLogoDraft(slug: string, asset: BrandLogoAsset | null) {
    setLogoDrafts((current) => ({
      ...current,
      [slug]: {
        logoUrl: asset?.secureUrl ?? null,
        logoPublicId: asset?.publicId ?? null,
        logoAsset: asset,
      },
    }));
    setSavedLogoSlug("");
    setPageNotice("");
  }

  function updateDetailsDraft(
    slug: string,
    field: keyof BrandDetailsDraft,
    value: string,
  ) {
    setDetailsDrafts((current) => ({
      ...current,
      [slug]: {
        ...(current[slug] ?? { name: "", slug, websiteUrl: "", status: "draft" as const }),
        [field]: value,
      },
    }));
    setSavedDetailsSlug("");
    setPageNotice("");
  }

  async function createBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;

    setPageError("");
    setPageNotice("");
    setSavedDetailsSlug("");

    const name = createDraft.name.trim();
    const slug = createDraft.slug.trim();

    if (!name) {
      setPageError("Enter a brand name.");
      return;
    }
    if (!isValidSlug(slug)) {
      setPageError("Use a lowercase slug with letters, numbers and single hyphens.");
      return;
    }
    if (slug === "betpawa") {
      setPageError("That slug is reserved for the text-only betPawa entry.");
      return;
    }

    let websiteUrl: string | null;
    try {
      websiteUrl = normalizeWebsiteUrl(createDraft.websiteUrl);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Enter a valid website address.");
      return;
    }

    setCreating(true);

    try {
      const response = await fetch("/api/admin/brands", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, websiteUrl }),
      });
      const created = await readResponse<BrandRecord>(response);

      setBrands((current) => [...current, created]
        .sort((first, second) => first.displayOrder - second.displayOrder || first.name.localeCompare(second.name)));
      setLogoDrafts((current) => ({ ...current, [created.slug]: toLogoDraft(created) }));
      setDetailsDrafts((current) => ({ ...current, [created.slug]: toDetailsDraft(created) }));
      setCreateDraft({ name: "", slug: "", websiteUrl: "" });
      setCreateSlugTouched(false);
      setPageNotice(`${created.name} was added as a draft. Upload its logo and review it before publishing.`);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to create this brand.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function saveDetails(brand: BrandRecord) {
    const draft = detailsDrafts[brand.slug] ?? toDetailsDraft(brand);
    if (!detailsChanged(brand, draft) || savingDetailsSlug || creating) return;

    const name = draft.name.trim();
    const slug = draft.slug.trim();

    if (!name) {
      setPageError("Brand name cannot be empty.");
      return;
    }
    if (!isValidSlug(slug)) {
      setPageError("Use a lowercase slug with letters, numbers and single hyphens.");
      return;
    }
    if (slug === "betpawa") {
      setPageError("That slug is reserved for the text-only betPawa entry.");
      return;
    }

    let websiteUrl: string | null;
    try {
      websiteUrl = normalizeWebsiteUrl(draft.websiteUrl);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Enter a valid website address.");
      return;
    }

    setSavingDetailsSlug(brand.slug);
    setPageError("");
    setPageNotice("");
    setSavedDetailsSlug("");

    try {
      const response = await fetch("/api/admin/brands", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentSlug: brand.slug,
          name,
          slug,
          websiteUrl,
          status: draft.status,
        }),
      });
      const saved = await readResponse<{
        currentSlug: string;
        slug: string;
        name: string;
        websiteUrl: string | null;
        status: BrandStatus;
      }>(response);

      setBrands((current) => current.map((item) => item.slug === saved.currentSlug
        ? { ...item, slug: saved.slug, name: saved.name, websiteUrl: saved.websiteUrl, status: saved.status }
        : item)
        .sort((first, second) => first.displayOrder - second.displayOrder || first.name.localeCompare(second.name)));

      setDetailsDrafts((current) => {
        const next = { ...current };
        delete next[saved.currentSlug];
        next[saved.slug] = {
          name: saved.name,
          slug: saved.slug,
          websiteUrl: saved.websiteUrl ?? "",
          status: saved.status,
        };
        return next;
      });

      setLogoDrafts((current) => {
        const next = { ...current };
        const existing = next[saved.currentSlug];
        delete next[saved.currentSlug];
        if (existing) next[saved.slug] = existing;
        return next;
      });

      setSavedDetailsSlug(saved.slug);
      setPageNotice(`${saved.name} details saved.`);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to save brand details.",
      );
    } finally {
      setSavingDetailsSlug("");
    }
  }

  async function saveLogo(brand: BrandRecord) {
    const draft = logoDrafts[brand.slug];
    if (!draft || savingLogoSlug || uploadingSlug || savingDetailsSlug) return;

    setSavingLogoSlug(brand.slug);
    setPageError("");
    setPageNotice("");
    setSavedLogoSlug("");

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
      setLogoDrafts((current) => ({
        ...current,
        [saved.slug]: {
          logoUrl: saved.logoUrl,
          logoPublicId: saved.logoPublicId,
          logoAsset: saved.logoAsset,
        },
      }));
      setSavedLogoSlug(brand.slug);
      setPageNotice(`${brand.name} logo saved.`);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to save this logo.",
      );
    } finally {
      setSavingLogoSlug("");
    }
  }

  const createSlugValid = isValidSlug(createDraft.slug);

  return (
    <div className={styles.manager}>
      <div className={styles.intro}>
        <span className={styles.eyebrow}>BRAND ASSETS</span>
        <h2>Client brands.</h2>
        <p>
          Add client records, keep their names and website details current, and
          upload approved logos. New brands start as drafts and do not appear
          in the public directory until they are published in the content store.
        </p>
      </div>

      {pageError && <p className={styles.error} role="alert">{pageError}</p>}
      {pageNotice && !pageError && <p className={styles.notice} role="status">{pageNotice}</p>}
      {loading && <p className={styles.loading}>Loading brand records...</p>}

      <section className={styles.createPanel} aria-labelledby="create-brand-title">
        <div className={styles.createHeading}>
          <span className={styles.createIcon}><Plus size={18} /></span>
          <div>
            <h3 id="create-brand-title">Add a brand</h3>
            <p>Create the record first, then upload its logo.</p>
          </div>
        </div>

        <form className={styles.createForm} onSubmit={(event) => void createBrand(event)}>
          <label className={styles.field}>
            <span>Brand name</span>
            <input
              type="text"
              value={createDraft.name}
              onChange={(event) => {
                const name = event.currentTarget.value;
                setCreateDraft((current) => ({
                  ...current,
                  name,
                  slug: createSlugTouched ? current.slug : slugify(name),
                }));
              }}
              maxLength={120}
              placeholder="e.g. New Client Brand"
              required
              disabled={creating}
            />
          </label>

          <label className={styles.field}>
            <span>Slug</span>
            <input
              type="text"
              value={createDraft.slug}
              onChange={(event) => {
                const slug = event.currentTarget.value.toLowerCase();
                setCreateSlugTouched(true);
                setCreateDraft((current) => ({ ...current, slug }));
              }}
              maxLength={100}
              placeholder="new-client-brand"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
              disabled={creating}
              aria-invalid={createDraft.slug.length > 0 && !createSlugValid}
            />
            <small>Lowercase letters, numbers and hyphens. Used as the record identifier.</small>
          </label>

          <label className={styles.field}>
            <span>Website URL <em>Optional</em></span>
            <input
              type="text"
              inputMode="url"
              value={createDraft.websiteUrl}
              onChange={(event) => {
                const websiteUrl = event.currentTarget.value;
                setCreateDraft((current) => ({ ...current, websiteUrl }));
              }}
              maxLength={2048}
              placeholder="https://example.com"
              disabled={creating}
            />
          </label>

          <div className={styles.createActions}>
            <span>New brands are created as drafts.</span>
            <button type="submit" className={styles.primaryButton} disabled={creating || !createDraft.name.trim() || !createSlugValid}>
              <Plus size={15} /> {creating ? "Adding brand..." : "Add brand"}
            </button>
          </div>
        </form>
      </section>

      {!loading && brands.length === 0 && !pageError && (
        <div className={styles.emptyState}>
          <ImagePlus size={22} />
          <p>No brand records were returned.</p>
        </div>
      )}

      {!loading && brands.length > 0 && (
        <div className={styles.grid}>
          {brands.map((brand) => {
            const logoDraft = logoDrafts[brand.slug] ?? toLogoDraft(brand);
            const detailsDraft = detailsDrafts[brand.slug] ?? toDetailsDraft(brand);
            const isSavingDetails = savingDetailsSlug === brand.slug;
            const isSavingLogo = savingLogoSlug === brand.slug;
            const logoUploading = uploadingSlug === brand.slug;
            const hasDetailsChanges = detailsChanged(brand, detailsDraft);
            const displayName = detailsDraft.name.trim() || brand.name;

            return (
              <article className={styles.card} key={brand.slug}>
                <header className={styles.cardHeader}>
                  <div>
                    <span className={styles.status}>{brand.status}</span>
                    <h3>{brand.name}</h3>
                  </div>
                  <div className={styles.savedStack}>
                    {savedDetailsSlug === brand.slug && (
                      <span className={styles.saved} role="status"><Check size={15} /> Details saved</span>
                    )}
                    {savedLogoSlug === brand.slug && (
                      <span className={styles.saved} role="status"><Check size={15} /> Logo saved</span>
                    )}
                  </div>
                </header>

                <div className={styles.detailsEditor}>
                  <h4>Brand details</h4>
                  <label className={styles.field}>
                    <span>Brand name</span>
                    <input
                      type="text"
                      value={detailsDraft.name}
                      onChange={(event) => updateDetailsDraft(brand.slug, "name", event.currentTarget.value)}
                      maxLength={120}
                      required
                      disabled={isSavingDetails || isSavingLogo || logoUploading}
                    />
                  </label>
                  <label className={styles.field}>
                    <span>Slug</span>
                    <input
                      type="text"
                      value={detailsDraft.slug}
                      onChange={(event) => updateDetailsDraft(brand.slug, "slug", event.currentTarget.value.toLowerCase())}
                      maxLength={100}
                      pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                      required
                      disabled={isSavingDetails || isSavingLogo || logoUploading}
                    />
                    <small>Changing the slug changes the brand&apos;s internal identifier.</small>
                  </label>
                  <label className={styles.field}>
                    <span>Website URL <em>Optional</em></span>
                    <input
                      type="text"
                      inputMode="url"
                      value={detailsDraft.websiteUrl}
                      onChange={(event) => updateDetailsDraft(brand.slug, "websiteUrl", event.currentTarget.value)}
                      maxLength={2048}
                      placeholder="https://example.com"
                      disabled={isSavingDetails || isSavingLogo || logoUploading}
                    />
                  </label>
                  <label className={styles.field}>
                    <span>Publication status</span>
                    <select
                      value={detailsDraft.status}
                      onChange={(event) => updateDetailsDraft(brand.slug, "status", event.currentTarget.value as BrandStatus)}
                      disabled={isSavingDetails || isSavingLogo || logoUploading}
                    >
                      <option value="draft">Draft — hidden from the public directory</option>
                      <option value="published">Published — visible in the public directory</option>
                      <option value="archived">Archived — hidden from the public directory</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => void saveDetails(brand)}
                    disabled={!hasDetailsChanges || Boolean(savingDetailsSlug) || Boolean(savingLogoSlug) || Boolean(uploadingSlug) || creating}
                  >
                    <Save size={14} /> {isSavingDetails ? "Saving details..." : "Save brand details"}
                  </button>
                </div>

                <MediaUploader
                  purpose="brand"
                  value={logoDraft.logoUrl}
                  publicId={logoDraft.logoPublicId}
                  alt={`${displayName} logo preview`}
                  label={`${displayName} logo`}
                  description="Use an approved master logo, preferably with a transparent background."
                  aspect="landscape"
                  onChange={(asset) => updateLogoDraft(brand.slug, asset)}
                  onUploadingChange={(uploading) => setUploadingSlug(uploading ? brand.slug : "")}
                  disabled={
                    Boolean(savingLogoSlug) ||
                    Boolean(savingDetailsSlug) ||
                    (uploadingSlug !== "" && uploadingSlug !== brand.slug)
                  }
                />

                <button
                  type="button"
                  className={styles.saveButton}
                  onClick={() => void saveLogo(brand)}
                  disabled={Boolean(savingLogoSlug) || Boolean(savingDetailsSlug) || Boolean(uploadingSlug) || creating}
                >
                  {isSavingLogo ? "Saving logo..." : "Save logo"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
