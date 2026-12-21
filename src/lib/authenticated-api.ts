
const API_URL = (
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

interface TokenResponse {
  token?: string;
}

export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

// Get a signed JWT using the current Better Auth session.
// The browser sends its session cookie automatically.
export async function getAuthToken(): Promise<string> {
  const response = await fetch(
    `${API_URL}/api/auth/token`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new ApiRequestError(
      "Your session has expired. Please sign in again.",
      response.status
    );
  }

  const result: TokenResponse = await response.json();

  if (
    typeof result.token !== "string" ||
    result.token.split(".").length !== 3
  ) {
    throw new ApiRequestError(
      "Unable to obtain a valid authentication token.",
      401
    );
  }

  return result.token;
}

// Send a request to a JWT-protected backend endpoint.
export async function authenticatedFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("API path must start with a single slash.");
  }

  const token = await getAuthToken();

  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(
    `${API_URL}${path}`,
    {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    }
  );

  return response;
}