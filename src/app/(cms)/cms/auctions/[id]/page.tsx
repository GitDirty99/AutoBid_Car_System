"use client";

import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsFetch, cmsJson, cmsList, cmsOne, idStr } from "@/lib/api/cms-client";
import { labelPeran, labelStatusLelang } from "@/lib/labels";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { datetimeLocalToIso, isoToDatetimeLocal } from "../auction-datetime";

type AuctionDoc = {
    _id?: string;
    carId?: string;
    createdByAdmin?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    currentHighestBid?: number;
    winnerUserId?: string;
};

type CarRow = { _id?: string; title?: string };

type UserRow = { _id?: string; name?: string; email?: string; role?: string };

const STATUSES = ["open", "closed"] as const;

export default function CmsAuctionEditPage() {
    const params = useParams();
    const aid = typeof params.id === "string" ? params.id : "";
    const router = useRouter();
    const [cars, setCars] = useState<CarRow[]>([]);
    const [adminUsers, setAdminUsers] = useState<UserRow[]>([]);
    const [allUsers, setAllUsers] = useState<UserRow[]>([]);
    const [carId, setCarId] = useState("");
    const [createdByAdmin, setCreatedByAdmin] = useState("");
    const [startLocal, setStartLocal] = useState("");
    const [endLocal, setEndLocal] = useState("");
    const [status, setStatus] = useState("open");
    const [currentHighestBid, setCurrentHighestBid] = useState(0);
    const [winnerUserId, setWinnerUserId] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [c, u] = await Promise.all([
                    cmsList<CarRow>("/api/cars"),
                    cmsList<UserRow>("/api/users")
                ]);
                if (cancelled) {
                    return;
                }
                setCars(c);
                setAllUsers(u);
                setAdminUsers(u.filter((x) => x.role === "admin"));
            } catch {
                /* */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!aid) {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const a = await cmsOne<AuctionDoc>(`/api/auctions/${aid}`);
                if (cancelled) {
                    return;
                }
                setCarId(a.carId ?? "");
                setCreatedByAdmin(a.createdByAdmin ?? "");
                setStartLocal(
                    a.startDate ? isoToDatetimeLocal(a.startDate) : ""
                );
                setEndLocal(a.endDate ? isoToDatetimeLocal(a.endDate) : "");
                setStatus(a.status ?? "open");
                setCurrentHighestBid(a.currentHighestBid ?? 0);
                setWinnerUserId(a.winnerUserId ?? "");
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof CmsApiError
                            ? e.message
                            : "Failed to load auction"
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
    }, [aid]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setSaving(true);
        try {
            const body: Record<string, unknown> = {
                carId,
                createdByAdmin,
                startDate: datetimeLocalToIso(startLocal),
                endDate: datetimeLocalToIso(endLocal),
                status,
                currentHighestBid: Number(currentHighestBid)
            };
            const w = winnerUserId.trim();
            body.winnerUserId = w === "" ? undefined : w;
            await cmsJson(`/api/auctions/${aid}`, {
                method: "PUT",
                body: JSON.stringify(body)
            });
            router.push("/cms/auctions");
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
        if (!globalThis.confirm("Delete this auction?")) {
            return;
        }
        try {
            const res = await cmsFetch(`/api/auctions/${aid}`, {
                method: "DELETE"
            });
            if (!res.ok) {
                const b = (await res.json()) as { message?: string };
                throw new CmsApiError(b.message ?? "Failed", res.status);
            }
            router.push("/cms/auctions");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof CmsApiError ? err.message : "Could not delete"
            );
        }
    }

    if (!aid) {
        return null;
    }

    return (
        <div className="mx-auto max-w-xl">
            <Link
                href="/cms/auctions"
                className="text-sm text-violet-600 hover:underline dark:text-violet-400"
            >
                ← Auction list
            </Link>
            <h1 className="mt-4 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                Edit auction
            </h1>

            {loading ? (
                <p className="mt-6 text-sm">Loading…</p>
            ) : (
                <form
                    onSubmit={onSubmit}
                    className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
                >
                    {error && <CmsAlert type="error">{error}</CmsAlert>}
                    <p className="text-xs text-zinc-500">
                        Change the car only if you are sure — normally one car
                        has one auction.
                    </p>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Car</span>
                        <select
                            required
                            value={carId}
                            onChange={(e) => setCarId(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        >
                            {cars.map((c) => (
                                <option key={idStr(c._id)} value={idStr(c._id)}>
                                    {c.title ?? "Car"}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Created by</span>
                        <select
                            required
                            value={createdByAdmin}
                            onChange={(e) => setCreatedByAdmin(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        >
                            {adminUsers.map((u) => (
                                <option key={idStr(u._id)} value={idStr(u._id)}>
                                    {u.name ?? u.email ?? "Admin"}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Start</span>
                        <input
                            type="datetime-local"
                            required
                            value={startLocal}
                            onChange={(e) => setStartLocal(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">End</span>
                        <input
                            type="datetime-local"
                            required
                            value={endLocal}
                            onChange={(e) => setEndLocal(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Status</span>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        >
                            {STATUSES.map((s) => (
                                <option key={s} value={s}>
                                    {labelStatusLelang(s)}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Highest bid</span>
                        <input
                            type="number"
                            required
                            min={0}
                            value={currentHighestBid}
                            onChange={(e) =>
                                setCurrentHighestBid(
                                    Number.parseInt(e.target.value, 10)
                                )
                            }
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Winner (optional)</span>
                        <select
                            value={winnerUserId}
                            onChange={(e) => setWinnerUserId(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        >
                            <option value="">Not set</option>
                            {allUsers.map((u) => (
                                <option key={idStr(u._id)} value={idStr(u._id)}>
                                    {u.name ?? u.email ?? "User"} ·{" "}
                                    {labelPeran(u.role ?? "")}
                                </option>
                            ))}
                        </select>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                            When you change status to Closed and leave this as
                            &quot;Not set&quot;, the winner is set from the top
                            bid (highest amount; newest bid time if tied).
                        </span>
                    </label>
                    <div className="flex flex-wrap gap-3">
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
                            className="rounded-xl border border-red-300 px-4 py-2 text-sm text-red-700 dark:border-red-800 dark:text-red-400"
                        >
                            Delete
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
