import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { fakeAuthCodes } from "@/lib/fake-provider-store";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const decision = params.get("decision");
  const clientId = params.get("client_id");
  const redirectUri = params.get("redirect_uri");
  const state = params.get("state");
  const codeChallenge = params.get("code_challenge");
  const codeChallengeMethod = params.get("code_challenge_method");
  const responseType = params.get("response_type");

  if (clientId !== process.env.FAKE_FIT_CLIENT_ID) {
    return new NextResponse("invalid client_id", { status: 400 });
  }
  if (!redirectUri || !state || !codeChallenge || codeChallengeMethod !== "S256" || responseType !== "code") {
    return new NextResponse("missing or invalid auth params", { status: 400 });
  }

  if (decision === "deny") {
    const url = new URL(redirectUri);
    url.searchParams.set("error", "access_denied");
    url.searchParams.set("state", state);
    return NextResponse.redirect(url);
  }

  if (decision === "allow") {
    const fakeUserId = "ff_user_001";
    const code = randomBytes(24).toString("base64url");
    fakeAuthCodes.set(`fakefit:${code}`, {
      provider: "fakefit",
      fakeUserId,
      codeChallenge,
      redirectUri,
      expiresAt: Date.now() + 60_000,
    });
    const url = new URL(redirectUri);
    url.searchParams.set("code", code);
    url.searchParams.set("state", state);
    return NextResponse.redirect(url);
  }

  const allowUrl = new URL(req.url);
  allowUrl.searchParams.set("decision", "allow");
  const denyUrl = new URL(req.url);
  denyUrl.searchParams.set("decision", "deny");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>FakeFit · Authorize bo-mini</title>
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      :root { color-scheme: dark; }
      body { background:#0b0b0f; color:#ededf2; font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; margin:0; min-height:100vh; display:grid; place-items:center; padding:24px; }
      .card { background:#16161d; border:1px solid #2a2a36; border-radius:14px; padding:32px; max-width:440px; width:100%; box-shadow:0 12px 40px rgba(0,0,0,.4); }
      .brand { font-size:11px; color:#7c5cff; letter-spacing:.16em; text-transform:uppercase; margin:0 0 10px; font-weight:700; }
      h1 { font-size:18px; margin:0 0 14px; line-height:1.4; }
      p { color:#9a9aa8; line-height:1.55; margin:0 0 22px; font-size:14px; }
      ul { color:#c9c9d4; font-size:13px; line-height:1.7; margin:0 0 22px; padding-left:18px; }
      .actions { display:flex; gap:10px; }
      a { padding:11px 16px; border-radius:9px; text-decoration:none; font-weight:600; flex:1; text-align:center; font-size:14px; }
      .allow { background:#7c5cff; color:white; }
      .allow:hover { background:#6b4def; }
      .deny { background:#1f1f29; color:#ededf2; }
      .deny:hover { background:#272733; }
    </style>
  </head>
  <body>
    <div class="card">
      <p class="brand">FakeFit · Sleep &amp; Recovery</p>
      <h1>Share your data with bo-mini?</h1>
      <p>bo-mini will be able to read the following from your FakeFit account:</p>
      <ul>
        <li>Nightly sleep duration, deep, and REM minutes</li>
        <li>Sleep efficiency score</li>
        <li>Resting heart rate</li>
      </ul>
      <div class="actions">
        <a class="allow" href="${escapeHtml(allowUrl.toString())}">Allow</a>
        <a class="deny" href="${escapeHtml(denyUrl.toString())}">Deny</a>
      </div>
    </div>
  </body>
</html>`;

  return new NextResponse(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
