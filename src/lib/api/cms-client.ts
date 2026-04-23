import { getStoredToken } from "@/lib/auth/session";

export { idStr } from "@/lib/api/id";

export class CmsApiError extends Error {
    readonly status: number;
    readonly body: unknown;

    constructor(message: string, status: number, body?: unknown) {
        super(message);
        this.name = "CmsApiError";
        this.status = status;
        this.body = body;
    }
}

export async function cmsFetch(path: string, init?: RequestInit): Promise<Response> {
    const token = getStoredToken();
    const headers = new Headers(init?.headers);
    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }
    if (init?.body !== undefined && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }
    return fetch(path, { ...init, headers });
}

export async function cmsJson<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await cmsFetch(path, init);
    let parsed: unknown;
    try {
        parsed = await res.json();
    } catch {
        parsed = null;
    }
    const body = parsed as { success?: boolean; message?: string } | null;
    if (!res.ok) {
        const msg =
            body && typeof body.message === "string"
                ? body.message
                : `HTTP ${res.status}`;
        throw new CmsApiError(msg, res.status, body);
    }
    return parsed as T;
}

export async function cmsList<T>(path: string): Promise<T[]> {
    const r = await cmsJson<{ success: boolean; data: T[] }>(path);
    return Array.isArray(r.data) ? r.data : [];
}

export async function cmsOne<T>(path: string): Promise<T> {
    const r = await cmsJson<{ success: boolean; data: T }>(path);
    if (r.data === undefined || r.data === null) {
        throw new CmsApiError("Not found", 404, r);
    }
    return r.data;
}
