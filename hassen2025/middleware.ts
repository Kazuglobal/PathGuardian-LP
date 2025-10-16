import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const ADMIN_SIGN_IN_PATH = "/admin/sign-in";
const ADMIN_HOME_PATH = "/admin/products";

export async function middleware(request: NextRequest) {
  const { nextUrl } = request;

  if (!nextUrl.pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  const isAuthenticated = Boolean(token);

  if (nextUrl.pathname === ADMIN_SIGN_IN_PATH) {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL(ADMIN_HOME_PATH, nextUrl));
    }
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    const signInUrl = new URL(ADMIN_SIGN_IN_PATH, nextUrl);
    signInUrl.searchParams.set("callbackUrl", nextUrl.toString());
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
