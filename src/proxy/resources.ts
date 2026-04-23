import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAuthToken } from "../lib/auth/jwt-auth-token";

function bearerToken(request: NextRequest): string | null {
    const raw = request.headers.get("authorization");
    if (!raw?.startsWith("Bearer ")) {
        return null;
    }
    const token = raw.slice("Bearer ".length).trim();
    return token.length > 0 ? token : null;
}

function authConfigured(): boolean {
    return Boolean(
        process.env.USER_PROXY_SECRET?.trim() ||
            process.env.AUTH_JWT_SECRET?.trim()
    );
}

/**
 * FR4/FR5: baca lelang & mobil publik.
 * FR7: riwayat bid per lelang publik jika ?auctionId=
 */
function isPublicResourceRequest(request: NextRequest): boolean {
    const { pathname, searchParams } = request.nextUrl;
    const method = request.method;

    if (
        method === "GET" &&
        (pathname === "/api/cars" || pathname.startsWith("/api/cars/"))
    ) {
        return true;
    }

    if (
        method === "GET" &&
        (pathname === "/api/auctions" ||
            pathname.startsWith("/api/auctions/"))
    ) {
        return true;
    }

    if (method === "GET" && pathname === "/api/bids") {
        const aid = searchParams.get("auctionId")?.trim();
        return Boolean(aid && aid.length > 0);
    }

    return false;
}

async function resolveAuth(request: NextRequest) {
    const token = bearerToken(request);
    if (!token) {
        return null;
    }

    const proxySecret = process.env.USER_PROXY_SECRET?.trim();
    if (proxySecret && token === proxySecret) {
        return { kind: "service" as const };
    }

    const jwtSecret = process.env.AUTH_JWT_SECRET?.trim();
    if (!jwtSecret) {
        return null;
    }

    const payload = await verifyAuthToken(token, jwtSecret);
    if (!payload) {
        return null;
    }

    return { kind: "jwt" as const, payload };
}

/**
 * Proxy untuk /api/cars, /api/auctions, /api/bids.
 * Menghapus x-auth-* dari client, lalu mengisi dari JWT / service secret.
 */
export async function runApiResourceProxy(
    request: NextRequest
): Promise<NextResponse> {
    const incomingId = request.headers.get("x-request-id");
    const requestId =
        incomingId && incomingId.length > 0 ? incomingId : crypto.randomUUID();

    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("x-auth-service");
    requestHeaders.delete("x-auth-user-id");
    requestHeaders.delete("x-auth-role");
    requestHeaders.set("x-request-id", requestId);

    if (isPublicResourceRequest(request)) {
        const res = NextResponse.next({
            request: { headers: requestHeaders }
        });
        res.headers.set("x-request-id", requestId);
        return res;
    }

    if (!authConfigured()) {
        const res = NextResponse.next({
            request: { headers: requestHeaders }
        });
        res.headers.set("x-request-id", requestId);
        return res;
    }

    const resolved = await resolveAuth(request);
    if (!resolved) {
        return NextResponse.json(
            {
                success: false,
                message:
                    "Unauthorized: sign in and send a valid access token, or use the configured service secret."
            },
            {
                status: 401,
                headers: { "x-request-id": requestId }
            }
        );
    }

    if (resolved.kind === "service") {
        requestHeaders.set("x-auth-service", "true");
    } else {
        requestHeaders.set("x-auth-user-id", resolved.payload.sub);
        requestHeaders.set("x-auth-role", resolved.payload.role);
    }

    const res = NextResponse.next({
        request: { headers: requestHeaders }
    });
    res.headers.set("x-request-id", requestId);
    return res;
}
