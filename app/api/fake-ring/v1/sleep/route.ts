import { NextResponse, type NextRequest } from "next/server";
import { fakeAccessTokens } from "@/lib/fake-provider-store";
import { getFakeFitSleep } from "@/lib/store";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "missing_token" }, { status: 401 });
  }
  const token = auth.slice("Bearer ".length);
  const session = fakeAccessTokens.get(`fakering:${token}`);
  if (!session || session.expiresAt < Date.now()) {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }

  // FakeRing reuses the same seeded sleep dataset but exposes it with
  // intentionally different field names: sleep_seconds (not sleep_minutes)
  // and a top-level `nights` array (not `records`).
  const base = getFakeFitSleep(session.fakeUserId);
  const nights = base.map((r) => ({
    night_of: r.date,
    sleep_seconds: r.sleep_minutes * 60,
    deep_seconds: r.deep_minutes * 60,
    rem_seconds: r.rem_minutes * 60,
    sleep_score: Math.round(r.efficiency * 100),
    resting_hr_bpm: r.hr_resting,
  }));

  return NextResponse.json({ nights });
}
