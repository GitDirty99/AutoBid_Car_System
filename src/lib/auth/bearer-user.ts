import { verifyAuthToken } from "@/lib/auth/jwt-auth-token";

/** Validates `Authorization: Bearer` using `AUTH_JWT_SECRET`. */
export async function getJwtUserFromRequest(
    request: Request
): Promise<{ userId: string; role: string } | null> {
    const raw = request.headers.get("authorization");
    if (!raw?.startsWith("Bearer ")) {
        return null;
    }
    const token = raw.slice("Bearer ".length).trim();
    if (!token) {
        return null;
    }
    const secret = process.env.AUTH_JWT_SECRET?.trim();
    if (!secret) {
        return null;
    }
    const payload = await verifyAuthToken(token, secret);
    if (!payload) {
        return null;
    }
    return { userId: payload.sub, role: payload.role };
}
