import { NextResponse, type NextRequest } from "next/server";
import { fakeAccessTokens } from "@/lib/fake-provider-store";
import { getFakeFitSleep } from "@/lib/store";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "missing_token" }, { status: 401 });
  }
  const token = auth.slice("Bearer ".length);
  const session = fakeAccessTokens.get(`fakefit:${token}`);
  if (!session || session.expiresAt < Date.now()) {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }

  const records = getFakeFitSleep(session.fakeUserId);
  return NextResponse.json({ records });
}
