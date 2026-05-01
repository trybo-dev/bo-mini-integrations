export type ProviderKey = "fakefit" | "fakering";

export interface ProviderConfig {
  key: ProviderKey;
  displayName: string;
  description: string;
  authUrl: string;
  tokenUrl: string;
  dataUrl: string;
  scope: string;
  clientIdEnv: string;
  clientSecretEnv: string;
  pkce: boolean;
}

export const PROVIDERS: Record<ProviderKey, ProviderConfig> = {
  fakefit: {
    key: "fakefit",
    displayName: "FakeFit",
    description: "Sleep & recovery data. PKCE + opaque encrypted state.",
    authUrl: "/api/fake-fit/oauth/authorize",
    tokenUrl: "/api/fake-fit/oauth/token",
    dataUrl: "/api/fake-fit/v1/sleep",
    scope: "sleep:read",
    clientIdEnv: "FAKE_FIT_CLIENT_ID",
    clientSecretEnv: "FAKE_FIT_CLIENT_SECRET",
    pkce: true,
  },
  fakering: {
    key: "fakering",
    displayName: "FakeRing",
    description: "Sleep ring. Signed JWT state, refresh-token rotation, sleep_seconds field.",
    authUrl: "/api/fake-ring/oauth/authorize",
    tokenUrl: "/api/fake-ring/oauth/token",
    dataUrl: "/api/fake-ring/v1/sleep",
    scope: "sleep:read",
    clientIdEnv: "FAKE_RING_CLIENT_ID",
    clientSecretEnv: "FAKE_RING_CLIENT_SECRET",
    pkce: true,
  },
};

export function isProviderKey(s: string): s is ProviderKey {
  return s === "fakefit" || s === "fakering";
}

export function listProviders(): ProviderConfig[] {
  return Object.values(PROVIDERS);
}
