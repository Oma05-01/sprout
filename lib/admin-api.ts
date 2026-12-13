
import { NextResponse } from "next/server";
import { getAdminSession } from "./admin-session";

export type CampaignPermission =
  | "read"
  | "create"
  | "update"
  | "delete"
  | "publish";

const campaignPermissions: Record<string, readonly CampaignPermission[]> = {
  owner: ["read", "create", "update", "delete", "publish"],
  admin: ["read", "create", "update", "delete", "publish"],
  editor: ["read", "create", "update"],
};

export function hasCampaignPermission(
  roleValue: unknown,
  permission: CampaignPermission,
): boolean {
  const roles = Array.isArray(roleValue)
    ? roleValue.map(String)
    : String(roleValue ?? "").split(",");

  return roles.some((role) =>
    campaignPermissions[role.trim()]?.includes(permission),
  );
}

export async function authorizeCampaignRequest(
  request: Request,
  permission: CampaignPermission,
) {
  const session = await getAdminSession(request.headers);

  if (!session) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { ok: false, error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (!hasCampaignPermission(session.user.role, permission)) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { ok: false, error: "You do not have permission for this action." },
        { status: 403 },
      ),
    };
  }

  return {
    authorized: true as const,
    session,
  };
}
