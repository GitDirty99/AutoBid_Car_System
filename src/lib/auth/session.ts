const TOKEN_KEY = "autobid_token";
const USER_KEY = "autobid_user";

export type SessionUser = {
    _id: string;
    name: string;
    email: string;
    role: string;
    createdAt?: string;
    updatedAt?: string;
};

function authChanged(): void {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("autobid-auth-changed"));
    }
}

function parseUserJson(raw: string): SessionUser | null {
    try {
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== "object") {
            return null;
        }
        const o = parsed as Record<string, unknown>;
        const _id = typeof o._id === "string" ? o._id : "";
        const name = typeof o.name === "string" ? o.name : "";
        const email = typeof o.email === "string" ? o.email : "";
        const role = typeof o.role === "string" ? o.role : "";
        if (!_id || !email || !role) {
            return null;
        }
        return {
            _id,
            name,
            email,
            role,
            createdAt: typeof o.createdAt === "string" ? o.createdAt : undefined,
            updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : undefined
        };
    } catch {
        return null;
    }
}

/** Cache agar useSyncExternalStore tidak loop: snapshot harus stabil (Object.is) jika data sama. */
let cachedUserRaw: string | null | undefined;
let cachedUserObject: SessionUser | null = null;

export function getStoredToken(): string | null {
    if (typeof window === "undefined") {
        return null;
    }
    return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): SessionUser | null {
    if (typeof window === "undefined") {
        return null;
    }
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
        return null;
    }
    return parseUserJson(raw);
}

/**
 * Untuk `useSyncExternalStore`: kembalikan referensi yang sama selama string JSON di localStorage tidak berubah.
 */
export function getStoredUserSnapshot(): SessionUser | null {
    if (typeof window === "undefined") {
        return null;
    }
    const raw = localStorage.getItem(USER_KEY);
    if (raw === cachedUserRaw) {
        return cachedUserObject;
    }
    cachedUserRaw = raw;
    if (!raw) {
        cachedUserObject = null;
        return null;
    }
    cachedUserObject = parseUserJson(raw);
    return cachedUserObject;
}

export function saveSession(token: string, user: SessionUser): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    authChanged();
}

export function clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    authChanged();
}

export function isAdminUser(user: SessionUser | null): boolean {
    return user?.role === "admin";
}
