import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

const ADMIN_ROLES = ["owner", "admin", "editor"] as const;

export function isAdminRole(role: unknown): boolean {
  if (typeof role !== "string") {
    return false;
  }

  const assignedRoles = role.split(",").map((item) => item.trim());

  return assignedRoles.some((item) =>
    ADMIN_ROLES.includes(item as (typeof ADMIN_ROLES)[number]),
  );
}

export async function getAdminSession(requestHeaders: Headers) {
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session || !isAdminRole(session.user.role)) {
    return null;
  }

  return session;
}

export async function requireAdminSession() {
  const session = await getAdminSession(await headers());

  if (!session) {
    redirect("/admin/login");
  }

  return session;
}
