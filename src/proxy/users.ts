import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
    type AuthTokenPayload,
    verifyAuthToken
} from "../lib/auth/jwt-auth-token";

const USERS_BASE = "/api/users";

function bearerToken(request: NextRequest): string | null {
    const raw = request.headers.get("authorization");
    if (!raw?.startsWith("Bearer ")) {
        return null;
    }
    const token = raw.slice("Bearer ".length).trim();
    return token.length > 0 ? token : null;
}

function bearerMatchesProxySecret(
    request: NextRequest,
    secret: string
): boolean {
    const token = bearerToken(request);
    return token !== null && token === secret;
}

function authAnyConfigured(): boolean {
    return Boolean(
        process.env.USER_PROXY_SECRET?.trim() ||
            process.env.AUTH_JWT_SECRET?.trim()
    );
}

function extractUserIdFromPath(pathname: string): string | null {
    if (pathname === USERS_BASE) {
        return null;
    }
    if (!pathname.startsWith(`${USERS_BASE}/`)) {
        return null;
    }
    const rest = pathname.slice(USERS_BASE.length + 1);
    if (rest.length === 0 || rest.includes("/")) {
        return null;
    }
    return rest;
}

async function jwtPayload(
    request: NextRequest
): Promise<AuthTokenPayload | null> {
    const token = bearerToken(request);
    const secret = process.env.AUTH_JWT_SECRET?.trim();
    if (!token || !secret) {
        return null;
    }
    return verifyAuthToken(token, secret);
}

function allowUserJwtAccess(
    request: NextRequest,
    payload: { sub: string; role: string }
): boolean {
    const { method } = request;
    const pathname = request.nextUrl.pathname;
    const targetId = extractUserIdFromPath(pathname);

    if (payload.role === "admin") {
        return true;
    }

    if (pathname === USERS_BASE && method === "GET") {
        return false;
    }

    if (
        targetId &&
        (method === "GET" || method === "PUT") &&
        payload.sub === targetId
    ) {
        return true;
    }

    return false;
}

/**
 * /api/users: x-request-id + auth.
 * Publik: POST /api/auth/register (buyer/seller only — see that route).
 * USER_PROXY_SECRET: Bearer sama → akses penuh (admin/service).
 * JWT (AUTH_JWT_SECRET): admin → penuh; non-admin → GET/PUT profil sendiri saja, bukan list/delete.
 */
export async function runUsersProxy(
    request: NextRequest
): Promise<NextResponse> {
    const incomingId = request.headers.get("x-request-id");
    const requestId =
        incomingId && incomingId.length > 0 ? incomingId : crypto.randomUUID();

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-request-id", requestId);

    if (authAnyConfigured()) {
        const proxySecret = process.env.USER_PROXY_SECRET?.trim();
        const isService = proxySecret
            ? bearerMatchesProxySecret(request, proxySecret)
            : false;

        if (!isService) {
            const payload = await jwtPayload(request);
            if (!payload || !allowUserJwtAccess(request, payload)) {
                const msg = payload
                    ? "Forbidden: you cannot access this user resource"
                    : "Unauthorized: sign in or use the configured service secret";
                return NextResponse.json(
                    { success: false, message: msg },
                    {
                        status: payload ? 403 : 401,
                        headers: { "x-request-id": requestId }
                    }
                );
            }
        }
    }

    const response = NextResponse.next({
        request: { headers: requestHeaders }
    });
    response.headers.set("x-request-id", requestId);
    return response;
}
