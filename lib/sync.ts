import { getValidAccessToken, appendSyncedRecords, getBaseUrl } from "@/lib/integrations";
import { PROVIDERS, type ProviderKey } from "@/lib/providers";
import type { SyncedSleepRecord } from "@/lib/store";

export type SyncResult = { added: number } | { error: string };

export async function syncProvider(userId: string, provider: ProviderKey): Promise<SyncResult> {
  const accessToken = await getValidAccessToken(userId, provider);
  if (!accessToken) return { error: "no_valid_token" };

  const cfg = PROVIDERS[provider];
  const url = new URL(cfg.dataUrl, await getBaseUrl());

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return { error: `provider_returned_${res.status}` };

  const raw = (await res.json()) as unknown;
  let normalized: SyncedSleepRecord[];
  try {
    normalized = normalize(provider, raw);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "normalize_failed" };
  }
  appendSyncedRecords(userId, provider, normalized);
  return { added: normalized.length };
}

interface FakeFitRecord {
  date: string;
  sleep_minutes: number;
  deep_minutes: number;
  rem_minutes: number;
  efficiency: number;
  hr_resting: number;
}

function normalize(provider: ProviderKey, raw: unknown): SyncedSleepRecord[] {
  // Provider-specific normalization. Adding a third provider currently means
  // adding another branch here — see TASK.md.
  if (provider === "fakefit") {
    const records = (raw as { records: FakeFitRecord[] }).records;
    return records.map((r) => ({
      date: r.date,
      sleepMinutes: r.sleep_minutes,
      deepMinutes: r.deep_minutes,
      remMinutes: r.rem_minutes,
      efficiency: r.efficiency,
      hrResting: r.hr_resting,
      syncedAt: Date.now(),
    }));
  }
  if (provider === "fakering") {
    throw new Error("fakering normalize not implemented");
  }
  throw new Error(`unknown provider: ${provider satisfies never}`);
}
