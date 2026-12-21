
import { createAuthClient } from "better-auth/react";

import {
  inferAdditionalFields,
} from "better-auth/client/plugins";

const authBaseURL =
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000";

export const authClient = createAuthClient({
  baseURL: authBaseURL,

  basePath: "/api/auth",

  fetchOptions: {
    credentials: "include",
  },

  // Match the additional user fields configured
  // in our separate Express Better Auth backend.
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
          defaultValue: "donor",
          input: false,
        },

        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },

        bloodGroup: {
          type: "string",
          required: true,
          input: true,
        },

        district: {
          type: "string",
          required: true,
          input: true,
        },

        upazila: {
          type: "string",
          required: true,
          input: true,
        },
      },
    }),
  ],
});

// Shared authentication actions
export const {
  signIn,
  signUp,
  signOut,
  useSession,
  getSession,
} = authClient;