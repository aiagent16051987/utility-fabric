export interface PiIdentity {
  uid: string;
  username: string;
}

export interface PiSignInCallback {
  accessToken: string;
  expiresIn: number | null;
}

export interface PiFetchResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type PiFetch = (input: string, init?: RequestInit) => Promise<PiFetchResponse>;

const AUTHORIZATION_ENDPOINT = "https://accounts.pinet.com/oauth/authorize";
const IDENTITY_ENDPOINT = "https://api.minepi.com/v2/me";
const MIN_TOKEN_LENGTH = 20;
const MAX_TOKEN_LENGTH = 4096;

function requiredText(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new Error(label + " is required and must be within the supported length.");
  }
  return value.trim();
}

export function buildPiSignInUrl(clientId: string, redirectUri: string, state: string): string {
  const id = requiredText(clientId, "Pi OAuth Client ID", 256);
  const callback = requiredText(redirectUri, "Redirect URI", 2048);
  const csrfState = requiredText(state, "OAuth state", 256);
  const parsed = new URL(callback);
  const local = parsed.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !local) {
    throw new Error("Pi Sign-in redirect URI must use HTTPS (HTTP is allowed only for loopback development).");
  }
  if (parsed.username || parsed.password || parsed.hash) {
    throw new Error("Pi Sign-in redirect URI must not contain credentials or a fragment.");
  }
  const url = new URL(AUTHORIZATION_ENDPOINT);
  url.searchParams.set("response_type", "token");
  url.searchParams.set("client_id", id);
  url.searchParams.set("redirect_uri", parsed.toString());
  url.searchParams.set("scope", "username");
  url.searchParams.set("state", csrfState);
  return url.toString();
}

export function parsePiSignInCallback(fragment: string, expectedState: string | null): PiSignInCallback {
  const params = new URLSearchParams(fragment.startsWith("#") ? fragment.slice(1) : fragment);
  const actualState = params.get("state");
  if (!expectedState || !actualState || actualState !== expectedState) {
    throw new Error("Pi Sign-in state validation failed. Restart sign-in; do not trust this callback.");
  }
  const oauthError = params.get("error");
  if (oauthError) {
    const messages: Record<string, string> = {
      access_denied: "Pi Sign-in was declined.",
      expired: "The Pi Sign-in request expired. Try again.",
      cancelled: "Pi Sign-in was cancelled.",
      server_error: "Pi Sign-in service reported an error."
    };
    throw new Error(messages[oauthError] ?? "Pi Sign-in failed (" + oauthError + ").");
  }
  const accessToken = params.get("access_token") ?? "";
  if (params.get("token_type")?.toLowerCase() !== "bearer" ||
      accessToken.length < MIN_TOKEN_LENGTH ||
      accessToken.length > MAX_TOKEN_LENGTH ||
      /\s/.test(accessToken)) {
    throw new Error("Pi Sign-in returned an invalid bearer token.");
  }
  const rawExpiry = params.get("expires_in");
  const expiresIn = rawExpiry === null ? null : Number(rawExpiry);
  if (expiresIn !== null && (!Number.isSafeInteger(expiresIn) || expiresIn <= 0)) {
    throw new Error("Pi Sign-in returned an invalid token lifetime.");
  }
  return { accessToken, expiresIn };
}

export async function verifyPiIdentity(accessToken: string, fetchImpl: PiFetch = fetch as PiFetch): Promise<PiIdentity> {
  if (typeof accessToken !== "string" ||
      accessToken.length < MIN_TOKEN_LENGTH ||
      accessToken.length > MAX_TOKEN_LENGTH ||
      /\s/.test(accessToken)) {
    throw new Error("A valid Pi access token is required.");
  }
  const response = await fetchImpl(IDENTITY_ENDPOINT, {
    method: "GET",
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
    credentials: "omit",
    cache: "no-store",
    redirect: "error"
  });
  const data = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok || !data || typeof data.uid !== "string" || !data.uid.trim() ||
      typeof data.username !== "string" || !data.username.trim()) {
    throw new Error("Pi Platform could not verify this sign-in. Check the app registration and try again.");
  }
  return { uid: data.uid, username: data.username };
}

export interface PiIdentityVerificationResult {
  identity: PiIdentity;
  serverVerified: boolean;
}

/**
 * Prefer the same-origin SoloHost verifier. Static GitHub Pages has no backend,
 * so it falls back to the official Pi /me endpoint for display-only identity.
 */
export async function verifyPiIdentityWithAppBackend(
  accessToken: string,
  fetchImpl: PiFetch = fetch as PiFetch
): Promise<PiIdentityVerificationResult> {
  const response = await fetchImpl("/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ accessToken }),
    credentials: "omit",
    cache: "no-store",
    redirect: "error"
  });
  if (response.status === 404 || response.status === 405) {
    return { identity: await verifyPiIdentity(accessToken, fetchImpl), serverVerified: false };
  }
  const data = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok || !data || data.verified !== true ||
      typeof data.uid !== "string" || !data.uid.trim() ||
      typeof data.username !== "string" || !data.username.trim()) {
    throw new Error("The app backend could not verify this Pi identity.");
  }
  return {
    identity: { uid: data.uid, username: data.username },
    serverVerified: true
  };
}
