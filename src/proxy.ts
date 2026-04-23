import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { runApiResourceProxy } from "./proxy/resources";
import { runUsersProxy } from "./proxy/users";

/**
 * Next.js 16: Middleware diganti konvensi proxy.ts (satu file per project).
 */
export async function proxy(request: NextRequest) {
    const path = request.nextUrl.pathname;
    if (path.startsWith("/api/users")) {
        return runUsersProxy(request);
    }
    if (
        path.startsWith("/api/cars") ||
        path.startsWith("/api/auctions") ||
        path.startsWith("/api/bids")
    ) {
        return runApiResourceProxy(request);
    }
    return NextResponse.next();
}

export const config = {
    matcher: [
        "/api/users",
        "/api/users/:path*",
        "/api/cars",
        "/api/cars/:path*",
        "/api/auctions",
        "/api/auctions/:path*",
        "/api/bids",
        "/api/bids/:path*"
    ]
};
