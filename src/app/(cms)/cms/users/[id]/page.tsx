"use client";

import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsFetch, cmsJson, cmsOne } from "@/lib/api/cms-client";
import { labelPeran } from "@/lib/labels";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ROLES = ["admin", "seller", "buyer"] as const;

type UserDoc = {
    _id?: string;
    name?: string;
    email?: string;
    role?: string;
};

export default function CmsUserEditPage() {
    const params = useParams();
    const id = typeof params.id === "string" ? params.id : "";
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("buyer");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!id) {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const u = await cmsOne<UserDoc>(`/api/users/${id}`);
                if (cancelled) {
                    return;
                }
                setName(u.name ?? "");
                setEmail(u.email ?? "");
                setRole(u.role ?? "buyer");
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof CmsApiError
                            ? e.message
                            : "Failed to load user"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [id]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setSaving(true);
        try {
            const patch: Record<string, string> = { name, email, role };
            if (password.trim().length > 0) {
                patch.password = password;
            }
            await cmsJson(`/api/users/${id}`, {
                method: "PUT",
                body: JSON.stringify(patch)
            });
            setPassword("");
            router.push("/cms/users");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof CmsApiError ? err.message : "Could not save"
            );
        } finally {
            setSaving(false);
        }
    }

    async function onDelete() {
        if (
            !globalThis.confirm(
                `Delete user ${email}? Related data may be affected.`
            )
        ) {
            return;
        }
        setError(null);
        try {
            const res = await cmsFetch(`/api/users/${id}`, {
                method: "DELETE"
            });
            if (!res.ok) {
                const b = (await res.json()) as { message?: string };
                throw new CmsApiError(b.message ?? "Delete failed", res.status);
            }
            router.push("/cms/users");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof CmsApiError ? err.message : "Could not delete"
            );
        }
    }

    if (!id) {
        return null;
    }

    return (
        <div className="mx-auto max-w-lg">
            <div className="flex items-center gap-4">
                <Link
                    href="/cms/users"
                    className="text-sm text-violet-600 hover:underline dark:text-violet-400"
                >
                    ← User list
                </Link>
            </div>
            <h1 className="mt-4 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                Edit user
            </h1>

            {loading ? (
                <p className="mt-6 text-sm text-zinc-500">Loading…</p>
            ) : (
                <form
                    onSubmit={onSubmit}
                    className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
                >
                    {error && <CmsAlert type="error">{error}</CmsAlert>}
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            Name
                        </span>
                        <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            Email
                        </span>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            New password (optional, min 8)
                        </span>
                        <input
                            type="password"
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                            placeholder="Leave blank to keep current"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            Role
                        </span>
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        >
                            {ROLES.map((r) => (
                                <option key={r} value={r}>
                                    {labelPeran(r)}
                                </option>
                            ))}
                        </select>
                    </label>
                    <div className="flex flex-wrap gap-3 pt-2">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-60"
                        >
                            {saving ? "Saving…" : "Save"}
                        </button>
                        <button
                            type="button"
                            onClick={onDelete}
                            className="rounded-xl border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                            Delete
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
