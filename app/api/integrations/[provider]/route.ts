import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/store";
import { revokeTokens } from "@/lib/integrations";
import { isProviderKey } from "@/lib/providers";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  if (!isProviderKey(provider)) {
    return NextResponse.json({ error: "unknown_provider" }, { status: 400 });
  }
  const user = await getCurrentUser();
  revokeTokens(user.id, provider);
  return NextResponse.json({ ok: true });
}
