/** Map API user payload to session fields after login/register + login. */

export function normalizeLoginUser(u: unknown): {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt?: string;
    updatedAt?: string;
} | null {
    if (!u || typeof u !== "object") {
        return null;
    }
    const o = u as Record<string, unknown>;
    const id =
        typeof o._id === "string"
            ? o._id
            : typeof o.id === "string"
              ? o.id
              : "";
    const name = typeof o.name === "string" ? o.name : "";
    const email = typeof o.email === "string" ? o.email : "";
    const role = typeof o.role === "string" ? o.role : "";
    if (!id || !email || !role) {
        return null;
    }
    return {
        id,
        name,
        email,
        role,
        createdAt: typeof o.createdAt === "string" ? o.createdAt : undefined,
        updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : undefined
    };
}
