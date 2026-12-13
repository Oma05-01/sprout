import { revalidateTag } from "next/cache";
import { PUBLIC_CONTENT_CACHE_TAG } from "./content-tags";

export function invalidatePublicContent() {
  revalidateTag(PUBLIC_CONTENT_CACHE_TAG, { expire: 0 });
}
