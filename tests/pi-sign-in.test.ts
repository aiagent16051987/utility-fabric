import { describe, expect, it, vi } from "vitest";
import { buildPiSignInUrl, parsePiSignInCallback, verifyPiIdentity, verifyPiIdentityWithAppBackend } from "../src/core/pi-sign-in";

describe("Pi Sign-in", () => {
  it("builds an implicit-flow authorization URL with state and minimum scope", () => {
    const url = new URL(buildPiSignInUrl("public-client-id", "https://app.example/signin/callback", "csrf-state"));
    expect(url.origin).toBe("https://accounts.pinet.com");
    expect(url.pathname).toBe("/oauth/authorize");
    expect(url.searchParams.get("response_type")).toBe("token");
    expect(url.searchParams.get("client_id")).toBe("public-client-id");
    expect(url.searchParams.get("redirect_uri")).toBe("https://app.example/signin/callback");
    expect(url.searchParams.get("scope")).toBe("username");
    expect(url.searchParams.get("state")).toBe("csrf-state");
  });

  it("rejects insecure non-loopback redirect URIs", () => {
    expect(() => buildPiSignInUrl("client", "http://app.example/callback", "state")).toThrow(/HTTPS/);
    expect(buildPiSignInUrl("client", "http://localhost:4173/callback", "state")).toContain("accounts.pinet.com");
  });

  it("rejects malformed callback state", () => {
    expect(() => parsePiSignInCallback("#access_token=" + "x".repeat(32) + "&token_type=Bearer&state=wrong", "expected")).toThrow(/state validation/);
    expect(() => parsePiSignInCallback("#access_token=" + "x".repeat(32) + "&token_type=Bearer", null)).toThrow(/state validation/);
  });

  it("rejects OAuth errors and malformed tokens", () => {
    expect(() => parsePiSignInCallback("#error=access_denied&state=s", "s")).toThrow(/declined/);
    expect(() => parsePiSignInCallback("#access_token=short&token_type=Bearer&state=s", "s")).toThrow(/invalid bearer token/);
    expect(() => parsePiSignInCallback("#access_token=" + "x".repeat(32) + "&token_type=Basic&state=s", "s")).toThrow(/invalid bearer token/);
    expect(() => parsePiSignInCallback("#access_token=" + "x".repeat(32) + "&token_type=Bearer&expires_in=0&state=s", "s")).toThrow(/lifetime/);
  });

  it("parses a valid callback only when state matches", () => {
    const result = parsePiSignInCallback("#access_token=" + "x".repeat(32) + "&token_type=Bearer&expires_in=3600&state=s", "s");
    expect(result).toEqual({ accessToken: "x".repeat(32), expiresIn: 3600 });
  });

  it("verifies identity through the Pi Platform API without persisting the token", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(init?.headers).toEqual({ Authorization: "Bearer " + "x".repeat(32), Accept: "application/json" });
      expect(init?.credentials).toBe("omit");
      expect(init?.cache).toBe("no-store");
      return { ok: true, status: 200, json: async () => ({ uid: "app-user-uid", username: "pioneer" }) };
    });
    await expect(verifyPiIdentity("x".repeat(32), fetchMock)).resolves.toEqual({ uid: "app-user-uid", username: "pioneer" });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("rejects an unverified or incomplete Pi identity", async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, status: 401, json: async () => ({}) }));
    await expect(verifyPiIdentity("x".repeat(32), fetchMock)).rejects.toThrow(/could not verify/);
  });
});


describe("Pi SDK backend identity verification", () => {
  it("uses the same-origin verifier when the SoloHost backend is present", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe("/api/auth/verify");
      expect(init?.method).toBe("POST");
      expect(init?.credentials).toBe("omit");
      expect(JSON.parse(String(init?.body))).toEqual({ accessToken: "x".repeat(32) });
      return { ok: true, status: 200, json: async () => ({ verified: true, uid: "server-uid", username: "pioneer" }) };
    });
    await expect(verifyPiIdentityWithAppBackend("x".repeat(32), fetchMock)).resolves.toEqual({
      identity: { uid: "server-uid", username: "pioneer" },
      serverVerified: true
    });
  });

  it("falls back to official Pi /me only when static hosting has no backend route", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === "/api/auth/verify") return { ok: false, status: 404, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ uid: "browser-uid", username: "pioneer" }) };
    });
    await expect(verifyPiIdentityWithAppBackend("x".repeat(32), fetchMock)).resolves.toEqual({
      identity: { uid: "browser-uid", username: "pioneer" },
      serverVerified: false
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not downgrade an explicit backend authentication failure to client verification", async () => {
    const fetchMock = vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ verified: false }) }));
    await expect(verifyPiIdentityWithAppBackend("x".repeat(32), fetchMock)).rejects.toThrow(/backend could not verify/);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
