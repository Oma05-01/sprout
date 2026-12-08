
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { admin as adminPlugin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";

import { mongoClient, mongoDb } from "./mongodb";

import {
  ac,
  ownerRole,
  adminRole,
  editorRole,
} from "./auth-permissions";

const baseURL = process.env.BETTER_AUTH_URL;
const secret = process.env.BETTER_AUTH_SECRET;

if (!baseURL) {
  throw new Error("Missing BETTER_AUTH_URL.");
}

if (!secret) {
  throw new Error("Missing BETTER_AUTH_SECRET.");
}

export const auth = betterAuth({
  appName: "Sprout Studio",

  baseURL,
  secret,

  database: mongodbAdapter(mongoDb, {
    client: mongoClient,
  }),

  user: {
    modelName: "admins",
  },

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
  },

  session: {
    modelName: "admin_sessions",
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 60,
  },

  account: {
    modelName: "admin_accounts",
  },

  verification: {
    modelName: "admin_verifications",
  },

  plugins: [
    adminPlugin({
      ac,
      roles: {
        owner: ownerRole,
        admin: adminRole,
        editor: editorRole,
      },
      defaultRole: "editor",
      adminRoles: ["owner"],
    }),

    nextCookies(),
  ],
});
