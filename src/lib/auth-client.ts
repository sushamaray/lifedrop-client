
import { createAuthClient } from "better-auth/react";

const authBaseURL =
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000";

export const authClient = createAuthClient({
  baseURL: authBaseURL,

  basePath: "/api/auth",

  fetchOptions: {
    credentials: "include",
  },
});

// Authentication actions
export const {
  signIn,
  signUp,
  signOut,
  useSession,
  getSession,
} = authClient;