import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";

// shortcut: in-memory rate limit is per-instance on serverless; upgrade to Redis/WAF when infra allows
const rateLimitMap = new Map();
const MAX_REQUESTS = 100;
const WINDOW_SIZE = 15 * 60 * 1000;
const BLOCK_DURATION = 15 * 60 * 1000;

const securityHeaders = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
};

function isRateLimited(ip) {
  const now = Date.now();
  const windowStart = now - WINDOW_SIZE;
  const requests = rateLimitMap.get(ip) || [];
  const validRequests = requests.filter((time) => time > windowStart);
  if (validRequests.length >= MAX_REQUESTS) return true;
  validRequests.push(now);
  rateLimitMap.set(ip, validRequests);
  return false;
}

function isBlocked(ip) {
  const blockedData = rateLimitMap.get(`blocked_${ip}`);
  if (!blockedData) return false;
  if (Date.now() > blockedData.blockedUntil) {
    rateLimitMap.delete(`blocked_${ip}`);
    return false;
  }
  return true;
}

function blockIP(ip) {
  rateLimitMap.set(`blocked_${ip}`, { blockedUntil: Date.now() + BLOCK_DURATION });
}

export async function proxy(req) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const pathname = req.nextUrl.pathname;
  const isApi = pathname.startsWith("/api/");

  // Public GET for storefront about-us page
  if ((pathname === "/api/admin/about-us" || pathname === "/api/admin/subscribe" || pathname === "/api/admin/team") && req.method === "GET") {
    return NextResponse.next();
  }

  const response = NextResponse.next();
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    if (isBlocked(ip) || isRateLimited(ip)) {
      if (!isBlocked(ip)) blockIP(ip);
      return NextResponse.json(
        {
          error: "Too many requests. Access temporarily blocked.",
          retryAfter: Math.ceil(BLOCK_DURATION / 1000 / 60),
        },
        {
          status: 429,
          headers: {
            "Retry-After": Math.ceil(BLOCK_DURATION / 1000).toString(),
            ...securityHeaders,
          },
        }
      );
    }

    try {
      const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
      const deny = (status, redirectPath) =>
        isApi
          ? NextResponse.json({ error: status === 403 ? "Forbidden" : "Unauthorized" }, { status })
          : NextResponse.redirect(new URL(redirectPath, req.url));

      if (!token) return deny(401, "/login?error=AccessDenied");
      if (token.exp && Date.now() >= token.exp * 1000) return deny(401, "/login?error=SessionExpired");
      if (!token.id || !token.email) return deny(401, "/login?error=InvalidToken");

      // NotificationBell allows any authenticated user to read/mark their own notifications
      const isNotificationRoute = pathname.startsWith("/api/admin/notifications") && req.method !== "DELETE";
      if (!isNotificationRoute && !token.isAdmin) {
        return deny(403, "/unauthorized");
      }

      response.headers.set("Cache-Control", "private, no-store, max-age=0");
    } catch {
      return isApi
        ? NextResponse.json({ error: "Authentication error" }, { status: 401 })
        : NextResponse.redirect(new URL("/login?error=SystemError", req.url));
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};