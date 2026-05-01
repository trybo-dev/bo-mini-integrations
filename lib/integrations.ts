import { headers } from "next/headers";
import { tokenStore, syncStore, lastSyncStore, type StoredToken, type SyncedSleepRecord } from "@/lib/store";
import { PROVIDERS, type ProviderKey } from "@/lib/providers";

const REFRESH_BUFFER_MS = 5 * 60 * 1000;

export interface TokenGrant {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export function saveTokens(userId: string, provider: ProviderKey, tokens: TokenGrant): void {
  tokenStore.set(`${userId}:${provider}`, {
    userId,
    provider,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: Date.now() + tokens.expiresIn * 1000,
    isActive: true,
  });
}

export function loadTokens(userId: string, provider: ProviderKey): StoredToken | null {
  const t = tokenStore.get(`${userId}:${provider}`);
  return t && t.isActive ? t : null;
}

export function revokeTokens(userId: string, provider: ProviderKey): void {
  const key = `${userId}:${provider}`;
  const existing = tokenStore.get(key);
  if (existing) tokenStore.set(key, { ...existing, isActive: false });
  syncStore.delete(key);
  lastSyncStore.delete(key);
}

export function listActiveIntegrations(userId: string): ProviderKey[] {
  const out: ProviderKey[] = [];
  for (const [key, value] of tokenStore.entries()) {
    if (key.startsWith(`${userId}:`) && value.isActive) {
      out.push(value.provider);
    }
  }
  return out;
}

export async function getValidAccessToken(userId: string, provider: ProviderKey): Promise<string | null> {
  // Read-then-write pattern below has a known concurrency issue:
  // two parallel callers read the same stored token, both refresh, the
  // second response overwrites the first — losing one rotated refresh token.
  // For providers without refresh rotation (FakeFit) this is invisible.
  // For providers that rotate (FakeRing), the next call after the race
  // will fail with invalid_grant.
  const stored = loadTokens(userId, provider);
  if (!stored) return null;

  if (stored.expiresAt - Date.now() > REFRESH_BUFFER_MS) {
    return stored.accessToken;
  }

  const refreshed = await refreshAccessToken(provider, stored.refreshToken);
  if (!refreshed) {
    return null;
  }

  saveTokens(userId, provider, refreshed);
  return refreshed.accessToken;
}

async function refreshAccessToken(
  provider: ProviderKey,
  refreshToken: string,
): Promise<TokenGrant | null> {
  const cfg = PROVIDERS[provider];
  const clientId = process.env[cfg.clientIdEnv];
  const clientSecret = process.env[cfg.clientSecretEnv];
  if (!clientId || !clientSecret) return null;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch(new URL(cfg.tokenUrl, await getBaseUrl()), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };

  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresIn: json.expires_in,
  };
}

export async function getBaseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) throw new Error("missing host header — getBaseUrl must be called in request scope");
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function getSyncedRecords(userId: string, provider: ProviderKey): SyncedSleepRecord[] {
  return syncStore.get(`${userId}:${provider}`) ?? [];
}

export function appendSyncedRecords(
  userId: string,
  provider: ProviderKey,
  records: SyncedSleepRecord[],
): void {
  // Note: this appends without de-duping by date. Re-running sync creates duplicates.
  const key = `${userId}:${provider}`;
  const existing = syncStore.get(key) ?? [];
  syncStore.set(key, [...existing, ...records]);
  lastSyncStore.set(key, Date.now());
}

export function getLastSyncAt(userId: string, provider: ProviderKey): number | null {
  return lastSyncStore.get(`${userId}:${provider}`) ?? null;
}
