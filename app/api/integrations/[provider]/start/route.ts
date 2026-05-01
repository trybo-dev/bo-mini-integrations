import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/store";
import { isProviderKey, PROVIDERS } from "@/lib/providers";
import { encryptState, generateCodeVerifier, codeChallengeFromVerifier } from "@/lib/oauth-state";
import { getBaseUrl } from "@/lib/integrations";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  if (!isProviderKey(provider)) {
    return NextResponse.json({ error: "unknown_provider" }, { status: 400 });
  }

  if (provider === "fakering") {
    // FakeRing connection is not yet wired up on the integration side.
    // The fake-provider routes (/api/fake-ring/*) are already running,
    // so all the simulator's pieces are in place — see TASK.md.
    return NextResponse.json({ error: "not_implemented" }, { status: 501 });
  }

  const cfg = PROVIDERS[provider];
  const clientId = process.env[cfg.clientIdEnv];
  if (!clientId) {
    return NextResponse.json({ error: "provider_not_configured" }, { status: 500 });
  }

  const user = await getCurrentUser();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await codeChallengeFromVerifier(codeVerifier);
  const state = encryptState({ userId: user.id, provider, codeVerifier });

  const baseUrl = await getBaseUrl();
  const authUrl = new URL(cfg.authUrl, baseUrl);
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set(
    "redirect_uri",
    new URL(`/api/integrations/${provider}/callback`, baseUrl).toString(),
  );
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", cfg.scope);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  return NextResponse.json({ authUrl: authUrl.toString() });
}
