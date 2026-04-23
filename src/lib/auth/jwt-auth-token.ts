import { SignJWT, jwtVerify } from "jose";

function secretKey(secret: string): Uint8Array {
    return new TextEncoder().encode(secret);
}

export async function signAuthToken(
    payload: { sub: string; role: string },
    secret: string,
    ttlSeconds: number
): Promise<string> {
    const key = secretKey(secret);
    return new SignJWT({ role: payload.role })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(payload.sub)
        .setIssuedAt()
        .setExpirationTime(new Date(Date.now() + ttlSeconds * 1000))
        .sign(key);
}

export type AuthTokenPayload = {
    sub: string;
    role: string;
    exp: number;
};

export async function verifyAuthToken(
    token: string,
    secret: string
): Promise<AuthTokenPayload | null> {
    try {
        const key = secretKey(secret);
        const { payload } = await jwtVerify(token, key, {
            algorithms: ["HS256"]
        });
        const sub = payload.sub;
        const role = payload.role;
        const exp = payload.exp;
        if (
            typeof sub !== "string" ||
            typeof role !== "string" ||
            typeof exp !== "number"
        ) {
            return null;
        }
        return { sub, role, exp };
    } catch {
        return null;
    }
}
