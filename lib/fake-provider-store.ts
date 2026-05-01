// Module-level in-memory state for the in-repo fake providers (FakeFit, FakeRing).
// Keys are namespaced by provider so a single map can serve both.
// This is the *provider's* state — not the integrating app's. They live in the
// same Next.js app for simulator convenience; in production they would be
// completely separate services.

export interface AuthCode {
  provider: "fakefit" | "fakering";
  fakeUserId: string;
  codeChallenge: string;
  redirectUri: string;
  expiresAt: number;
}

export interface AccessTokenSession {
  provider: "fakefit" | "fakering";
  fakeUserId: string;
  expiresAt: number;
}

export interface RefreshTokenSession {
  provider: "fakefit" | "fakering";
  fakeUserId: string;
}

// Keyed by `${provider}:${code|token}`.
export const fakeAuthCodes = new Map<string, AuthCode>();
export const fakeAccessTokens = new Map<string, AccessTokenSession>();
export const fakeRefreshTokens = new Map<string, RefreshTokenSession>();
