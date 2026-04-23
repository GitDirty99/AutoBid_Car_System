"use client";

import { CmsApiError, cmsFetch } from "@/lib/api/cms-client";
import { useRef, useState, type ChangeEvent } from "react";

type AuthPayload = {
    token: string;
    expire: number;
    signature: string;
    publicKey: string;
    urlEndpoint: string;
};

type UploadOk = {
    url?: string;
    message?: string;
};

function pickErrorMessage(body: unknown, fallback: string): string {
    if (body && typeof body === "object" && "message" in body) {
        const m = (body as { message: unknown }).message;
        if (typeof m === "string" && m.length > 0) {
            return m;
        }
    }
    return fallback;
}

export function CmsImageKitUpload({
    onUploaded,
    disabled
}: {
    onUploaded: (url: string) => void;
    disabled?: boolean;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file || disabled) {
            return;
        }
        if (file.size > 15 * 1024 * 1024) {
            setError("File too large (max 15 MB).");
            return;
        }
        setError(null);
        setBusy(true);
        try {
            const authRes = await cmsFetch("/api/imagekit/auth");
            if (!authRes.ok) {
                const b: unknown = await authRes.json().catch(() => null);
                throw new CmsApiError(
                    pickErrorMessage(
                        b,
                        "Could not start the upload. Try signing in again."
                    ),
                    authRes.status,
                    b
                );
            }
            const auth = (await authRes.json()) as AuthPayload;
            const fd = new FormData();
            fd.append("file", file);
            fd.append(
                "fileName",
                file.name.replace(/[^\w.\-]/g, "_") || "upload.jpg"
            );
            fd.append("publicKey", auth.publicKey);
            fd.append("signature", auth.signature);
            fd.append("token", auth.token);
            fd.append("expire", String(auth.expire));
            fd.append("folder", "/cars");

            const up = await fetch(
                "https://upload.imagekit.io/api/v1/files/upload",
                { method: "POST", body: fd }
            );
            const raw: unknown = await up.json().catch(() => null);
            if (!up.ok) {
                throw new Error(
                    pickErrorMessage(raw, `Upload failed (${up.status})`)
                );
            }
            const body = raw as UploadOk;
            const url = typeof body.url === "string" ? body.url : "";
            if (!url) {
                throw new Error(
                    "The file was sent but no link came back. Try again."
                );
            }
            onUploaded(url);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Upload failed."
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="flex flex-col gap-2">
            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={onFileChange}
                disabled={disabled || busy}
            />
            <button
                type="button"
                disabled={disabled || busy}
                onClick={() => inputRef.current?.click()}
                className="w-fit rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
                {busy ? "Uploading…" : "Add photo from device"}
            </button>
            {error && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                    {error}
                </p>
            )}
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Photos: JPEG, PNG, WebP, or GIF. Max size 15 MB.
            </p>
        </div>
    );
}
