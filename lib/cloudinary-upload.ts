
import {
  MEDIA_POLICIES,
  type MediaPurpose,
} from "./media-constants";
import type { CloudinaryMediaAsset } from "./db/media-schema";

export type { CloudinaryMediaAsset } from "./db/media-schema";


interface SignaturePayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  uploadPreset: string;
  assetFolder: string;
  allowedFormats: string[];
  allowedMimeTypes: string[];
  maxBytes: number;
  tags: string;
  overwrite: string;
  uploadUrl: string;
}

interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

interface CloudinaryUploadResponse {
  public_id?: string;
  error?: {
    message?: string;
  };
}

export type UploadProgressCallback = (percentage: number) => void;

async function readJson<T>(response: Response): Promise<T> {
  const result = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !result.ok || !result.data) {
    throw new Error(result.error ?? "The media request failed.");
  }

  return result.data;
}

function uploadToCloudinary(
  file: File,
  signature: SignaturePayload,
  onProgress?: UploadProgressCallback,
): Promise<CloudinaryUploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("api_key", signature.apiKey);
    formData.append("timestamp", String(signature.timestamp));
    formData.append("signature", signature.signature);
    formData.append("upload_preset", signature.uploadPreset);
    formData.append("asset_folder", signature.assetFolder);
    formData.append(
      "allowed_formats",
      signature.allowedFormats.join(","),
    );
    formData.append("tags", signature.tags);
    formData.append("overwrite", signature.overwrite);

    const xhr = new XMLHttpRequest();

    xhr.open("POST", signature.uploadUrl);
    xhr.timeout = 120_000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percentage = Math.round(
          (event.loaded / event.total) * 100,
        );

        onProgress(percentage);
      }
    };

    xhr.onload = () => {
      let result: CloudinaryUploadResponse;

      try {
        result = JSON.parse(xhr.responseText) as CloudinaryUploadResponse;
      } catch {
        reject(new Error("Cloudinary returned an invalid response."));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(
          new Error(
            result.error?.message ?? "Cloudinary upload failed.",
          ),
        );
        return;
      }

      resolve(result);
    };

    xhr.onerror = () => {
      reject(new Error("Network error during image upload."));
    };

    xhr.ontimeout = () => {
      reject(new Error("The image upload timed out. Please try again."));
    };

    xhr.onabort = () => {
      reject(new Error("Image upload was cancelled."));
    };

    xhr.send(formData);
  });
}

export type ManagedUploadPurpose = Extract<MediaPurpose, "campaign" | "brand" | "founder" | "site">;
export type CloudinaryMediaAssetFor<
  Purpose extends ManagedUploadPurpose,
> = Omit<CloudinaryMediaAsset, "purpose"> & { purpose: Purpose };

export async function uploadCloudinaryImage<
  Purpose extends ManagedUploadPurpose,
>(
  file: File,
  purpose: Purpose,
  onProgress?: UploadProgressCallback,
): Promise<CloudinaryMediaAssetFor<Purpose>> {
  const policy = MEDIA_POLICIES[purpose];

  if (
    !policy.allowedMimeTypes.some(
      (mimeType) => mimeType === file.type,
    )
  ) {
    throw new Error("This image format is not supported.");
  }

  if (file.size <= 0 || file.size > policy.maxBytes) {
    throw new Error(
      `Image must be smaller than ${Math.round(
        policy.maxBytes / 1024 / 1024,
      )} MB.`,
    );
  }

  // Request a signature for this specific upload.
  const signatureResponse = await fetch(
    "/api/admin/media/signature",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        purpose,
        contentType: file.type,
        sizeBytes: file.size,
      }),
    },
  );

  const signature = await readJson<SignaturePayload>(
    signatureResponse,
  );

  // Upload the image directly to Cloudinary.
  const uploadResponse = await uploadToCloudinary(
    file,
    signature,
    onProgress,
  );

  if (!uploadResponse.public_id) {
    throw new Error("Cloudinary did not return an asset identifier.");
  }

  // Never trust the client upload response as final asset metadata.
  // Ask our server to verify the stored asset with Cloudinary.
  const verificationResponse = await fetch(
    "/api/admin/media/verify",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        purpose,
        publicId: uploadResponse.public_id,
      }),
    },
  );

  return readJson<CloudinaryMediaAssetFor<Purpose>>(verificationResponse);
}
