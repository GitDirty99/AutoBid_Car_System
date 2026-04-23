"use client";

import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsJson } from "@/lib/api/cms-client";
import { labelPeran } from "@/lib/labels";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const ROLES = ["admin", "seller", "buyer"] as const;

export default function CmsUserNewPage() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<string>("buyer");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await cmsJson("/api/users", {
                method: "POST",
                body: JSON.stringify({ name, email, password, role })
            });
            router.push("/cms/users");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof CmsApiError
                    ? err.message
                    : "Could not create user"
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mx-auto max-w-lg">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                New user
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Password must be at least 8 characters.
            </p>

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
                        Password
                    </span>
                    <input
                        type="password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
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
                <div className="flex gap-3 pt-2">
                    <button
                        type="submit"
                        disabled={loading}
                        className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-60"
                    >
                        {loading ? "Saving…" : "Save"}
                    </button>
                    <Link
                        href="/cms/users"
                        className="rounded-xl border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    );
}
