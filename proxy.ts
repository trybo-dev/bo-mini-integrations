import { NextResponse, type NextRequest } from "next/server";

const DEFAULT_USER_ID = "u_sarah";

export function proxy(req: NextRequest) {
  const res = NextResponse.next();
  if (!req.cookies.get("userId")) {
    res.cookies.set("userId", DEFAULT_USER_ID, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
    });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
