
import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultStatements,
  adminAc,
} from "better-auth/plugins/admin/access";

const statement = {
  ...defaultStatements,

  campaigns: [
    "create",
    "read",
    "update",
    "delete",
    "publish",
  ],

  brands: [
    "create",
    "read",
    "update",
    "delete",
    "publish",
  ],

  applications: [
    "read",
    "update",
    "delete",
  ],

  siteSettings: [
    "read",
    "update",
  ],
} as const;

export const ac = createAccessControl(statement);

export const ownerRole = ac.newRole({
  ...adminAc.statements,
  campaigns: [
    "create",
    "read",
    "update",
    "delete",
    "publish",
  ],
  brands: [
    "create",
    "read",
    "update",
    "delete",
    "publish",
  ],
  applications: [
    "read",
    "update",
    "delete",
  ],
  siteSettings: [
    "read",
    "update",
  ],
});

export const adminRole = ac.newRole({
  campaigns: [
    "create",
    "read",
    "update",
    "delete",
    "publish",
  ],
  brands: [
    "create",
    "read",
    "update",
    "delete",
    "publish",
  ],
  applications: [
    "read",
    "update",
  ],
  siteSettings: [
    "read",
    "update",
  ],
});

export const editorRole = ac.newRole({
  campaigns: [
    "create",
    "read",
    "update",
  ],
  brands: [
    "create",
    "read",
    "update",
  ],
});
