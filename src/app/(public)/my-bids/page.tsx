"use client";

import {
    CarImageThumb,
    firstCarImageUrl
} from "@/components/car-image-thumb";
import { idStr } from "@/lib/api/id";
import {
    PublicApiError,
    authorizedJson,
    publicOne
} from "@/lib/api/public-api";
import { getStoredToken, getStoredUserSnapshot } from "@/lib/auth/session";
import { formatIdr } from "@/lib/format";
import { labelStatusLelang } from "@/lib/labels";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";

type BidRow = {
    _id?: string;
    auctionId?: string;
    userId?: string;
    amount?: number;
    bidTime?: string;
    bidderName?: string;
};

type AuctionMeta = {
    title: string;
    imageUrl?: string;
    status?: string;
    currentHighestBid?: number;
};

function subscribeSession(cb: () => void): () => void {
    window.addEventListener("autobid-auth-changed", cb);
    window.addEventListener("storage", cb);
    return () => {
        window.removeEventListener("autobid-auth-changed", cb);
        window.removeEventListener("storage", cb);
    };
}

async function fetchAuctionMeta(auctionId: string): Promise<AuctionMeta> {
    try {
        const a = await publicOne<{
            carId?: string;
            status?: string;
            currentHighestBid?: number;
        }>(`/api/auctions/${encodeURIComponent(auctionId)}`);
        if (a.carId) {
            const c = await publicOne<{ title?: string; images?: string[] }>(
                `/api/cars/${encodeURIComponent(a.carId)}`
            );
            return {
                title: c.title?.trim() || "Car",
                imageUrl: firstCarImageUrl(c.images),
                status: a.status,
                currentHighestBid: a.currentHighestBid
            };
        }
        return {
            title: "Car",
            status: a.status,
            currentHighestBid: a.currentHighestBid
        };
    } catch {
        return { title: `Auction …${auctionId.slice(-6)}` };
    }
}

export default function MyBidsPage() {
    const reduceMotion = useReducedMotion();
    const sessionUser = useSyncExternalStore(
        subscribeSession,
        getStoredUserSnapshot,
        () => null
    );
    const [bids, setBids] = useState<BidRow[]>([]);
    const [auctionMeta, setAuctionMeta] = useState<
        Record<string, AuctionMeta>
    >({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        if (!sessionUser) {
            setBids([]);
            setAuctionMeta({});
            setLoading(false);
            setError(null);
            return;
        }
        const token = getStoredToken();
        if (!token) {
            setError("Your session expired. Please sign in again.");
            setBids([]);
            setAuctionMeta({});
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const r = await authorizedJson<{ success: boolean; data: BidRow[] }>(
                `/api/bids?userId=${encodeURIComponent(sessionUser._id)}`,
                { method: "GET", token }
            );
            const list = Array.isArray(r.data) ? r.data : [];
            const auctionIds = [
                ...new Set(
                    list
                        .map((b) => b.auctionId)
                        .filter((id): id is string => Boolean(id))
                )
            ];
            const entries = await Promise.all(
                auctionIds.map(
                    async (id) => [id, await fetchAuctionMeta(id)] as const
                )
            );
            const meta = Object.fromEntries(entries);
            setAuctionMeta(meta);
            setBids(list);
        } catch (e) {
            setError(
                e instanceof PublicApiError
                    ? e.message
                    : "Could not load your bids."
            );
            setBids([]);
            setAuctionMeta({});
        } finally {
            setLoading(false);
        }
    }, [sessionUser]);

    useEffect(() => {
        queueMicrotask(() => {
            void load();
        });
    }, [load]);

    return (
        <main className="mx-auto max-w-3xl flex-1 px-4 py-10 sm:px-6">
            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.35 }}
            >
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                    My bids
                </h1>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Cars you bid on, your offer, and how it compares to the
                    current high (newest first).
                </p>
            </motion.div>

            {!sessionUser ? (
                <p className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">
                    <Link
                        href="/login"
                        className="font-medium text-violet-600 hover:underline dark:text-violet-400"
                    >
                        Sign in
                    </Link>{" "}
                    to see your bid history.
                </p>
            ) : loading ? (
                <p className="mt-8 text-sm text-zinc-500">Loading…</p>
            ) : error ? (
                <p
                    className="mt-8 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200"
                    role="alert"
                >
                    {error}
                </p>
            ) : bids.length === 0 ? (
                <p className="mt-8 text-sm text-zinc-600 dark:text-zinc-400">
                    You haven&apos;t placed any bids yet.{" "}
                    <Link
                        href="/auctions"
                        className="font-medium text-violet-600 hover:underline dark:text-violet-400"
                    >
                        Browse auctions
                    </Link>
                    .
                </p>
            ) : (
                <ul className="mt-8 space-y-3">
                    {bids.map((b, i) => {
                        const aid = b.auctionId ?? "";
                        const meta = aid ? auctionMeta[aid] : undefined;
                        const title = meta?.title ?? (
                            aid ? `Auction …${aid.slice(-6)}` : "—"
                        );
                        const cover = meta?.imageUrl;
                        const high = meta?.currentHighestBid;
                        const your = b.amount;
                        const ahead =
                            your !== undefined &&
                            high !== undefined &&
                            your >= high;

                        return (
                            <motion.li
                                key={idStr(b._id)}
                                initial={
                                    reduceMotion ? false : { opacity: 0, y: 6 }
                                }
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    delay: reduceMotion ? 0 : i * 0.03
                                }}
                            >
                                {aid ? (
                                    <Link
                                        href={`/auctions/${encodeURIComponent(aid)}`}
                                        className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-violet-700"
                                    >
                                        <CarImageThumb
                                            src={cover}
                                            alt={title}
                                            className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
                                            sizes="112px"
                                            priority={i === 0 && Boolean(cover)}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <span
                                                    className={
                                                        meta?.status === "open"
                                                            ? "rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                                                            : "rounded-md bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200"
                                                    }
                                                >
                                                    {labelStatusLelang(
                                                        meta?.status
                                                    )}
                                                </span>
                                                <div className="text-right">
                                                    <span className="block text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                                                        {your !== undefined
                                                            ? formatIdr(your)
                                                            : "—"}
                                                    </span>
                                                    <span className="text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                                                        Your bid
                                                    </span>
                                                </div>
                                            </div>
                                            <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-50">
                                                {title}
                                            </p>
                                            {high !== undefined && (
                                                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                                    Auction high:{" "}
                                                    <span className="tabular-nums font-medium text-zinc-800 dark:text-zinc-200">
                                                        {formatIdr(high)}
                                                    </span>
                                                    {ahead ? (
                                                        <span className="ml-2 text-emerald-700 dark:text-emerald-400">
                                                            · At or above high
                                                        </span>
                                                    ) : (
                                                        <span className="ml-2 text-amber-700 dark:text-amber-400">
                                                            · Below current high
                                                        </span>
                                                    )}
                                                </p>
                                            )}
                                            <p className="mt-1 text-xs text-zinc-500">
                                                {b.bidderName?.trim() ||
                                                sessionUser.name?.trim() ? (
                                                    <>
                                                        Bidder:{" "}
                                                        <span className="text-zinc-700 dark:text-zinc-300">
                                                            {b.bidderName?.trim() ||
                                                                sessionUser.name?.trim() ||
                                                                "You"}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>Bidder: You</>
                                                )}
                                                {b.bidTime ? (
                                                    <>
                                                        {" "}
                                                        ·{" "}
                                                        {new Date(
                                                            b.bidTime
                                                        ).toLocaleString("en-US")}
                                                    </>
                                                ) : null}
                                            </p>
                                        </div>
                                    </Link>
                                ) : (
                                    <div className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                                        <div className="min-w-0 flex-1 text-sm text-zinc-600 dark:text-zinc-400">
                                            Missing auction reference.
                                        </div>
                                    </div>
                                )}
                            </motion.li>
                        );
                    })}
                </ul>
            )}
        </main>
    );
}
