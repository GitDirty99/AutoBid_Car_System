"use client";

import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsFetch, cmsJson, cmsList, cmsOne, idStr } from "@/lib/api/cms-client";
import { labelPeran, labelStatusLelang } from "@/lib/labels";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { datetimeLocalToIso, isoToDatetimeLocal } from "../../auctions/auction-datetime";

type BidDoc = {
    _id?: string;
    auctionId?: string;
    userId?: string;
    amount?: number;
    bidTime?: string;
    bidderName?: string;
};

type AuctionOpt = { _id?: string; carId?: string; status?: string };

type CarOpt = { _id?: string; title?: string };

type UserOpt = { _id?: string; name?: string; email?: string; role?: string };

export default function CmsBidDetailPage() {
    const params = useParams();
    const bidId = typeof params.id === "string" ? params.id : "";
    const router = useRouter();
    const [auctions, setAuctions] = useState<AuctionOpt[]>([]);
    const [cars, setCars] = useState<CarOpt[]>([]);
    const [users, setUsers] = useState<UserOpt[]>([]);
    const [auctionId, setAuctionId] = useState("");
    const [userId, setUserId] = useState("");
    const [amount, setAmount] = useState(0);
    const [bidTimeLocal, setBidTimeLocal] = useState("");
    const [bidderNameHint, setBidderNameHint] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [a, c, u] = await Promise.all([
                    cmsList<AuctionOpt>("/api/auctions"),
                    cmsList<CarOpt>("/api/cars"),
                    cmsList<UserOpt>("/api/users")
                ]);
                if (!cancelled) {
                    setAuctions(a);
                    setCars(c);
                    setUsers(u);
                }
            } catch {
                /* */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    function judulLelang(a: AuctionOpt): string {
        const t =
            cars.find((c) => idStr(c._id) === a.carId)?.title ?? "Car";
        return `${t} · ${labelStatusLelang(a.status)}`;
    }

    useEffect(() => {
        if (!bidId) {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const b = await cmsOne<BidDoc>(`/api/bids/${bidId}`);
                if (cancelled) {
                    return;
                }
                setAuctionId(b.auctionId ?? "");
                setUserId(b.userId ?? "");
                setAmount(b.amount ?? 0);
                setBidderNameHint(
                    b.bidderName?.trim() ? b.bidderName.trim() : null
                );
                setBidTimeLocal(
                    b.bidTime ? isoToDatetimeLocal(b.bidTime) : ""
                );
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof CmsApiError
                            ? e.message
                            : "Failed to load bid"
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
    }, [bidId]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setSaving(true);
        try {
            await cmsJson(`/api/bids/${bidId}`, {
                method: "PUT",
                body: JSON.stringify({
                    auctionId,
                    userId,
                    amount: Number(amount),
                    bidTime:
                        bidTimeLocal.trim() === ""
                            ? undefined
                            : datetimeLocalToIso(bidTimeLocal)
                })
            });
            router.push("/cms/bids");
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
        if (!globalThis.confirm("Delete this bid?")) {
            return;
        }
        try {
            const res = await cmsFetch(`/api/bids/${bidId}`, {
                method: "DELETE"
            });
            if (!res.ok) {
                const b = (await res.json()) as { message?: string };
                throw new CmsApiError(b.message ?? "Failed", res.status);
            }
            router.push("/cms/bids");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof CmsApiError ? err.message : "Could not delete"
            );
        }
    }

    if (!bidId) {
        return null;
    }

    return (
        <div className="mx-auto max-w-xl">
            <Link
                href="/cms/bids"
                className="text-sm text-violet-600 hover:underline dark:text-violet-400"
            >
                ← Bid list
            </Link>
            <h1 className="mt-4 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                Edit bid
            </h1>

            {loading ? (
                <p className="mt-6 text-sm">Loading…</p>
            ) : (
                <form
                    onSubmit={onSubmit}
                    className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
                >
                    {error && <CmsAlert type="error">{error}</CmsAlert>}
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                        Editing bids manually can leave data inconsistent. Use
                        only for administrative fixes.
                    </p>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Auction</span>
                        <select
                            required
                            value={auctionId}
                            onChange={(e) => setAuctionId(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        >
                            {auctions.map((a) => {
                                const id = idStr(a._id);
                                return (
                                    <option key={id} value={id}>
                                        {judulLelang(a)}
                                    </option>
                                );
                            })}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Bidder</span>
                        <select
                            required
                            value={userId}
                            onChange={(e) => setUserId(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        >
                            {users.map((u) => (
                                <option key={idStr(u._id)} value={idStr(u._id)}>
                                    {u.name ?? u.email ?? "User"} ·{" "}
                                    {labelPeran(u.role ?? "")}
                                </option>
                            ))}
                        </select>
                        {bidderNameHint && (
                            <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                Resolved name: {bidderNameHint}
                            </span>
                        )}
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Amount (IDR)</span>
                        <input
                            type="number"
                            required
                            min={1}
                            value={amount}
                            onChange={(e) =>
                                setAmount(Number.parseInt(e.target.value, 10))
                            }
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">
                            Bid time (optional)
                        </span>
                        <input
                            type="datetime-local"
                            value={bidTimeLocal}
                            onChange={(e) => setBidTimeLocal(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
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
