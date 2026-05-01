import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/store";
import { listActiveIntegrations, getLastSyncAt, getSyncedRecords } from "@/lib/integrations";
import { listProviders } from "@/lib/providers";

export async function GET() {
  const user = await getCurrentUser();
  const active = new Set(listActiveIntegrations(user.id));

  const providers = listProviders().map((p) => ({
    key: p.key,
    displayName: p.displayName,
    description: p.description,
    connected: active.has(p.key),
    lastSyncAt: getLastSyncAt(user.id, p.key),
    recordCount: getSyncedRecords(user.id, p.key).length,
  }));

  return NextResponse.json({
    user: { id: user.id, name: user.name, timezone: user.timezone },
    providers,
  });
}
