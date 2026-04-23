/** GET publik ke /api/* tanpa Bearer (selaras proxy). */

export class PublicApiError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "PublicApiError";
        this.status = status;
    }
}

export async function publicJson<T>(path: string): Promise<T> {
    const res = await fetch(path);
    let parsed: unknown;
    try {
        parsed = await res.json();
    } catch {
        parsed = null;
    }
    const body = parsed as { message?: string } | null;
    if (!res.ok) {
        throw new PublicApiError(
            body && typeof body.message === "string"
                ? body.message
                : `HTTP ${res.status}`,
            res.status
        );
    }
    return parsed as T;
}

export async function publicList<T>(path: string): Promise<T[]> {
    const r = await publicJson<{ success: boolean; data: T[] }>(path);
    return Array.isArray(r.data) ? r.data : [];
}

export async function publicOne<T>(path: string): Promise<T> {
    const r = await publicJson<{ success: boolean; data: T }>(path);
    if (r.data === undefined || r.data === null) {
        throw new PublicApiError("Not found", 404);
    }
    return r.data;
}

/** Authenticated /api/* (proxy forwards JWT to trusted headers). */
export async function authorizedJson<T>(
    path: string,
    init: {
        method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
        token: string;
        body?: unknown;
    }
): Promise<T> {
    const headers: Record<string, string> = {
        Authorization: `Bearer ${init.token}`
    };
    if (init.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }
    const res = await fetch(path, {
        method: init.method,
        headers,
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined
    });
    let parsed: unknown;
    try {
        parsed = await res.json();
    } catch {
        parsed = null;
    }
    const body = parsed as { message?: string } | null;
    if (!res.ok) {
        throw new PublicApiError(
            body && typeof body.message === "string"
                ? body.message
                : `HTTP ${res.status}`,
            res.status
        );
    }
    return parsed as T;
}
