import { NextResponse, type NextRequest } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { fakeAuthCodes, fakeAccessTokens, fakeRefreshTokens } from "@/lib/fake-provider-store";

const ACCESS_TOKEN_TTL_S = 60 * 60;

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const clientId = form.get("client_id");
  const clientSecret = form.get("client_secret");
  const grantType = form.get("grant_type");

  if (clientId !== process.env.FAKE_RING_CLIENT_ID || clientSecret !== process.env.FAKE_RING_CLIENT_SECRET) {
    return NextResponse.json({ error: "invalid_client" }, { status: 401 });
  }

  if (grantType === "authorization_code") {
    const code = String(form.get("code") ?? "");
    const codeVerifier = String(form.get("code_verifier") ?? "");
    const stored = fakeAuthCodes.get(`fakering:${code}`);
    fakeAuthCodes.delete(`fakering:${code}`);
    if (!stored) return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    if (stored.expiresAt < Date.now()) {
      return NextResponse.json({ error: "expired_code" }, { status: 400 });
    }
    const computed = createHash("sha256").update(codeVerifier).digest("base64url");
    if (computed !== stored.codeChallenge) {
      return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    }
    return issueTokens(stored.fakeUserId);
  }

  if (grantType === "refresh_token") {
    const refreshToken = String(form.get("refresh_token") ?? "");
    const key = `fakering:${refreshToken}`;
    const stored = fakeRefreshTokens.get(key);
    if (!stored) return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    // FakeRing ROTATES refresh tokens — old refresh token is invalidated,
    // a brand-new one is issued. Reusing the old refresh token after this
    // call returns invalid_grant.
    fakeRefreshTokens.delete(key);
    return issueTokens(stored.fakeUserId);
  }

  return NextResponse.json({ error: "unsupported_grant_type" }, { status: 400 });
}

function issueTokens(fakeUserId: string) {
  const accessToken = randomBytes(24).toString("base64url");
  const refreshToken = randomBytes(24).toString("base64url");
  fakeAccessTokens.set(`fakering:${accessToken}`, {
    provider: "fakering",
    fakeUserId,
    expiresAt: Date.now() + ACCESS_TOKEN_TTL_S * 1000,
  });
  fakeRefreshTokens.set(`fakering:${refreshToken}`, {
    provider: "fakering",
    fakeUserId,
  });
  return NextResponse.json({
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: ACCESS_TOKEN_TTL_S,
    token_type: "Bearer",
    scope: "sleep:read",
  });
}
