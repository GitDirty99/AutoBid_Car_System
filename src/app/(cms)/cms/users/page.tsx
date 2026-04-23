"use client";

import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsList, idStr } from "@/lib/api/cms-client";
import { labelPeran } from "@/lib/labels";
import Link from "next/link";
import { useEffect, useState } from "react";

type UserRow = {
    _id?: string;
    name?: string;
    email?: string;
    role?: string;
};

export default function CmsUsersPage() {
    const [rows, setRows] = useState<UserRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await cmsList<UserRow>("/api/users");
                if (!cancelled) {
                    setRows(data);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof CmsApiError
                            ? e.message
                            : "Failed to load users"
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
    }, []);

    return (
        <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                        Users
                    </h1>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        Create, edit, or remove user accounts.
                    </p>
                </div>
                <Link
                    href="/cms/users/new"
                    className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
                >
                    + New user
                </Link>
            </div>

            {error && (
                <div className="mt-6">
                    <CmsAlert type="error">{error}</CmsAlert>
                </div>
            )}

            <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
                        <tr>
                            <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                                Name
                            </th>
                            <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                                Email
                            </th>
                            <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                                Role
                            </th>
                            <th className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {loading ? (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-4 py-8 text-center text-zinc-500"
                                >
                                    Loading…
                                </td>
                            </tr>
                        ) : rows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-4 py-8 text-center text-zinc-500"
                                >
                                    No users yet
                                </td>
                            </tr>
                        ) : (
                            rows.map((u) => {
                                const id = idStr(u._id);
                                return (
                                    <tr
                                        key={id}
                                        className="bg-white dark:bg-zinc-950"
                                    >
                                        <td className="px-4 py-3 text-zinc-900 dark:text-zinc-100">
                                            {u.name ?? "—"}
                                        </td>
                                        <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                                            {u.email ?? "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                                {labelPeran(u.role ?? "—")}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/cms/users/${id}`}
                                                className="text-violet-600 hover:underline dark:text-violet-400"
                                            >
                                                Edit
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
