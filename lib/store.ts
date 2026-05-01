import { cookies } from "next/headers";
import users from "@/data/users.json";
import fakeFitUsers from "@/data/fake-fit-users.json";
import fakeFitSleep from "@/data/fake-fit-sleep.json";
import type { ProviderKey } from "@/lib/providers";

export interface User {
  id: string;
  name: string;
  phone: string;
  timezone: string;
}

export interface StoredToken {
  userId: string;
  provider: ProviderKey;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  isActive: boolean;
}

export interface SyncedSleepRecord {
  date: string;
  sleepMinutes: number;
  deepMinutes: number;
  remMinutes: number;
  efficiency: number;
  hrResting: number;
  syncedAt: number;
}

// Module-level in-memory maps. Reset on cold start.
// In real Bo this would be Supabase + RLS.
export const tokenStore = new Map<string, StoredToken>();
export const syncStore = new Map<string, SyncedSleepRecord[]>();
export const lastSyncStore = new Map<string, number>();

const USERS = users as User[];
const FAKEFIT_USERS = fakeFitUsers as Record<string, { boUserId: string; email: string }>;
type FakeFitSleepRecord = {
  date: string;
  sleep_minutes: number;
  deep_minutes: number;
  rem_minutes: number;
  efficiency: number;
  hr_resting: number;
};
const FAKEFIT_SLEEP = fakeFitSleep as Record<string, FakeFitSleepRecord[]>;

export function getUsers(): User[] {
  return USERS;
}

export function getUserById(id: string): User | null {
  return USERS.find((u) => u.id === id) ?? null;
}

export async function getCurrentUser(): Promise<User> {
  const store = await cookies();
  const id = store.get("userId")?.value;
  return getUserById(id ?? USERS[0].id) ?? USERS[0];
}

export function getFakeFitUserByBoId(boUserId: string): { fakeFitUserId: string; email: string } | null {
  for (const [fakeFitUserId, info] of Object.entries(FAKEFIT_USERS)) {
    if (info.boUserId === boUserId) {
      return { fakeFitUserId, email: info.email };
    }
  }
  return null;
}

export function getFakeFitUserById(fakeFitUserId: string): { boUserId: string; email: string } | null {
  return FAKEFIT_USERS[fakeFitUserId] ?? null;
}

export function getFakeFitSleep(fakeFitUserId: string): FakeFitSleepRecord[] {
  return FAKEFIT_SLEEP[fakeFitUserId] ?? [];
}
