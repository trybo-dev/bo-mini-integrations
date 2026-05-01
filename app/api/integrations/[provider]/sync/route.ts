import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/store";
import { isProviderKey } from "@/lib/providers";
import { syncProvider } from "@/lib/sync";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  if (!isProviderKey(provider)) {
    return NextResponse.json({ error: "unknown_provider" }, { status: 400 });
  }
  const user = await getCurrentUser();
  const result = await syncProvider(user.id, provider);
  if ("error" in result) {
    return NextResponse.json(result, { status: 400 });
  }
  return NextResponse.json(result);
}
