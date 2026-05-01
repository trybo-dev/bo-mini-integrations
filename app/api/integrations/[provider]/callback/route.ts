import { NextResponse, type NextRequest } from "next/server";
import { isProviderKey, PROVIDERS } from "@/lib/providers";
import { decryptState } from "@/lib/oauth-state";
import { saveTokens, getBaseUrl, type TokenGrant } from "@/lib/integrations";
import { syncProvider } from "@/lib/sync";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  const baseUrl = await getBaseUrl();

  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/integrations?error=${reason}`, baseUrl));

  if (!isProviderKey(provider)) return fail("unknown_provider");

  const code = req.nextUrl.searchParams.get("code");
  const stateToken = req.nextUrl.searchParams.get("state");
  if (!code || !stateToken) return fail("missing_code_or_state");

  let state;
  try {
    state = decryptState(stateToken);
  } catch {
    return fail("invalid_state");
  }
  if (state.provider !== provider) return fail("provider_mismatch");

  const cfg = PROVIDERS[provider];
  const clientId = process.env[cfg.clientIdEnv];
  const clientSecret = process.env[cfg.clientSecretEnv];
  if (!clientId || !clientSecret) return fail("provider_not_configured");

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: new URL(`/api/integrations/${provider}/callback`, baseUrl).toString(),
    code_verifier: state.codeVerifier,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const tokenRes = await fetch(new URL(cfg.tokenUrl, baseUrl), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenRes.ok) return fail("token_exchange_failed");

  const json = (await tokenRes.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };
  const grant: TokenGrant = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresIn: json.expires_in,
  };
  saveTokens(state.userId, provider, grant);

  // First sync, fire-and-forget so the redirect is snappy.
  syncProvider(state.userId, provider).catch(() => {});

  return NextResponse.redirect(new URL(`/integrations?connected=${provider}`, baseUrl));
}
