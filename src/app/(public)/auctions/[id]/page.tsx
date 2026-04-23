"use client";

import { formatIdr } from "@/lib/format";
import { idStr } from "@/lib/api/id";
import {
    PublicApiError,
    authorizedJson,
    publicList,
    publicOne
} from "@/lib/api/public-api";
import {
    getStoredToken,
    getStoredUserSnapshot,
    type SessionUser
} from "@/lib/auth/session";
import { labelStatusLelang, labelStatusMobil } from "@/lib/labels";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
    useCallback,
    useEffect,
    useState,
    useSyncExternalStore,
    type FormEvent
} from "react";
import { motion, useReducedMotion } from "framer-motion";

type Auction = {
    _id?: string;
    carId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    currentHighestBid?: number;
    winnerUserId?: string;
    winnerName?: string;
};

type Car = {
    _id?: string;
    title?: string;
    brand?: string;
    model?: string;
    year?: number;
    description?: string;
    startingPrice?: number;
    status?: string;
    images?: string[];
};

type Bid = {
    _id?: string;
    userId?: string;
    amount?: number;
    bidTime?: string;
    bidderName?: string;
};

type AuctionPhase = "not_open" | "upcoming" | "live" | "ended" | "invalid_dates";

function getAuctionPhase(a: Auction): AuctionPhase {
    if (a.status !== "open") {
        return "not_open";
    }
    const now = Date.now();
    const startMs = Date.parse(a.startDate ?? "");
    const endMs = Date.parse(a.endDate ?? "");
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
        return "invalid_dates";
    }
    if (now < startMs) {
        return "upcoming";
    }
    if (now > endMs) {
        return "ended";
    }
    return "live";
}

function bidFloor(auction: Auction, car: Car | null): number {
    const high = auction.currentHighestBid ?? 0;
    const start = car?.startingPrice ?? 0;
    return Math.max(high, start);
}

function canBidAsUser(u: SessionUser | null): u is SessionUser {
    return u !== null && (u.role === "buyer" || u.role === "admin");
}

function subscribeSession(cb: () => void): () => void {
    window.addEventListener("autobid-auth-changed", cb);
    window.addEventListener("storage", cb);
    return () => {
        window.removeEventListener("autobid-auth-changed", cb);
        window.removeEventListener("storage", cb);
    };
}

export default function LelangDetailPage() {
    const params = useParams();
    const aid = typeof params.id === "string" ? params.id : "";
    const reduceMotion = useReducedMotion();
    const [auction, setAuction] = useState<Auction | null>(null);
    const [car, setCar] = useState<Car | null>(null);
    const [bids, setBids] = useState<Bid[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [bidAmount, setBidAmount] = useState("");
    const [bidSubmitting, setBidSubmitting] = useState(false);
    const [bidError, setBidError] = useState<string | null>(null);

    const sessionUser = useSyncExternalStore(
        subscribeSession,
        getStoredUserSnapshot,
        () => null
    );

    const reloadAuctionAndBids = useCallback(async () => {
        const a = await publicOne<Auction>(`/api/auctions/${aid}`);
        setAuction(a);
        const carId = a.carId;
        if (carId) {
            try {
                const c = await publicOne<Car>(`/api/cars/${carId}`);
                setCar(c);
            } catch {
                setCar(null);
            }
        } else {
            setCar(null);
        }
        const b = await publicList<Bid>(
            `/api/bids?auctionId=${encodeURIComponent(aid)}`
        );
        setBids(b);
    }, [aid]);

    useEffect(() => {
        if (!aid) {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const a = await publicOne<Auction>(`/api/auctions/${aid}`);
                if (cancelled) {
                    return;
                }
                setAuction(a);
                const carId = a.carId;
                if (carId) {
                    try {
                        const c = await publicOne<Car>(`/api/cars/${carId}`);
                        if (!cancelled) {
                            setCar(c);
                        }
                    } catch {
                        if (!cancelled) {
                            setCar(null);
                        }
                    }
                }
                const b = await publicList<Bid>(
                    `/api/bids?auctionId=${encodeURIComponent(aid)}`
                );
                if (!cancelled) {
                    setBids(b);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof PublicApiError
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

    const phase = auction ? getAuctionPhase(auction) : "invalid_dates";
    const floor =
        auction !== null ? bidFloor(auction, car) : 0;
    const minBidExclusive = floor + 1;

    async function onSubmitBid(e: FormEvent) {
        e.preventDefault();
        setBidError(null);
        if (!auction || !canBidAsUser(sessionUser)) {
            return;
        }
        const token = getStoredToken();
        if (!token) {
            setBidError("Your session expired. Please sign in again.");
            return;
        }
        const raw = Number.parseFloat(bidAmount.replace(/,/g, ""));
        if (!Number.isFinite(raw) || raw <= floor) {
            setBidError(
                `Enter an amount higher than ${formatIdr(floor)} (current minimum to beat).`
            );
            return;
        }
        setBidSubmitting(true);
        try {
            await authorizedJson<{ success: boolean; message?: string }>(
                "/api/bids",
                {
                    method: "POST",
                    token,
                    body: {
                        auctionId: aid,
                        userId: sessionUser._id,
                        amount: raw
                    }
                }
            );
            setBidAmount("");
            await reloadAuctionAndBids();
        } catch (err) {
            setBidError(
                err instanceof PublicApiError
                    ? err.message
                    : "Could not place bid. Try again."
            );
        } finally {
            setBidSubmitting(false);
        }
    }

    if (!aid) {
        return null;
    }

    return (
        <main className="mx-auto max-w-3xl flex-1 px-4 py-10 sm:px-6">
            <Link
                href="/auctions"
                className="text-sm text-violet-600 hover:underline dark:text-violet-400"
            >
                ← All auctions
            </Link>

            {loading ? (
                <p className="mt-8 text-sm text-zinc-500">Loading…</p>
            ) : error ? (
                <p className="mt-8 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
                    {error}
                </p>
            ) : auction ? (
                <motion.article
                    className="mt-6"
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className={
                                auction.status === "open"
                                    ? "rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                                    : "rounded-md bg-zinc-200 px-2 py-0.5 text-xs font-medium dark:bg-zinc-700"
                            }
                        >
                            {labelStatusLelang(auction.status)}
                        </span>
                    </div>
                    <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                        {car?.title ?? "Car auction"}
                    </h1>
                    {car && (
                        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                            {car.brand} {car.model} · {car.year} · car{" "}
                            <span className="font-medium">
                                {labelStatusMobil(car.status)}
                            </span>
                        </p>
                    )}
                    <p className="mt-4 text-lg font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                        Highest bid:{" "}
                        {auction.currentHighestBid !== undefined
                            ? formatIdr(auction.currentHighestBid)
                            : "—"}
                    </p>
                    {car?.startingPrice !== undefined && (
                        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                            Starting price: {formatIdr(car.startingPrice)}
                        </p>
                    )}
                    <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
                        <strong>Starts:</strong>{" "}
                        {auction.startDate
                            ? new Date(auction.startDate).toLocaleString(
                                  "en-US"
                              )
                            : "—"}
                        <br />
                        <strong>Ends:</strong>{" "}
                        {auction.endDate
                            ? new Date(auction.endDate).toLocaleString("en-US")
                            : "—"}
                    </p>
                    {(auction.winnerUserId || auction.winnerName) && (
                        <p className="mt-2 text-sm text-violet-700 dark:text-violet-400">
                            {auction.winnerName ? (
                                <>
                                    Winner:{" "}
                                    <strong>{auction.winnerName}</strong>
                                </>
                            ) : (
                                <>A winner has been set for this auction.</>
                            )}
                        </p>
                    )}
                    {car?.description && (
                        <p className="mt-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                            {car.description}
                        </p>
                    )}
                    {car?.images && car.images.length > 0 && (
                        <ul className="mt-4 flex flex-wrap gap-2">
                            {car.images.slice(0, 4).map((url, i) => (
                                <li
                                    key={`${i}-${url.slice(0, 64)}`}
                                    className="relative h-24 w-32 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800"
                                >
                                    <Image
                                        src={url}
                                        alt=""
                                        fill
                                        sizes="128px"
                                        className="object-cover"
                                        priority={i === 0}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}

                    <section className="mt-10 rounded-xl border border-zinc-200 bg-zinc-50/80 p-5 dark:border-zinc-800 dark:bg-zinc-900/40 sm:p-6">
                        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                            Place a bid
                        </h2>
                        {phase === "not_open" && (
                            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                This auction is not open for bidding.
                            </p>
                        )}
                        {phase === "invalid_dates" && (
                            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                Schedule information is unavailable.
                            </p>
                        )}
                        {phase === "upcoming" && (
                            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                Bidding has not started yet. Check the start
                                time above.
                            </p>
                        )}
                        {phase === "ended" && (
                            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                This auction has ended. You can still view bid
                                history below.
                            </p>
                        )}
                        {phase === "live" && !sessionUser && (
                            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                <Link
                                    href="/login"
                                    className="font-medium text-violet-600 hover:underline dark:text-violet-400"
                                >
                                    Sign in
                                </Link>{" "}
                                or{" "}
                                <Link
                                    href="/register"
                                    className="font-medium text-violet-600 hover:underline dark:text-violet-400"
                                >
                                    register as a buyer
                                </Link>{" "}
                                to place a bid.
                            </p>
                        )}
                        {phase === "live" &&
                            sessionUser &&
                            sessionUser.role === "seller" && (
                                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                    Seller accounts cannot place bids. Use a
                                    buyer account to participate.
                                </p>
                            )}
                        {phase === "live" && canBidAsUser(sessionUser) && (
                            <form
                                onSubmit={onSubmitBid}
                                className="mt-4 flex flex-col gap-3"
                            >
                                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                    Your offer must be higher than{" "}
                                    <span className="font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
                                        {formatIdr(floor)}
                                    </span>
                                    .
                                </p>
                                <label className="flex flex-col gap-1.5 text-sm">
                                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                        Bid amount (IDR)
                                    </span>
                                    <input
                                        type="number"
                                        inputMode="numeric"
                                        min={minBidExclusive}
                                        step={1}
                                        required
                                        value={bidAmount}
                                        onChange={(ev) =>
                                            setBidAmount(ev.target.value)
                                        }
                                        placeholder={String(minBidExclusive)}
                                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-violet-500/30 focus:border-violet-500 focus:ring-4 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
                                    />
                                </label>
                                {bidError && (
                                    <p
                                        className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200"
                                        role="alert"
                                    >
                                        {bidError}
                                    </p>
                                )}
                                <button
                                    type="submit"
                                    disabled={bidSubmitting}
                                    className="inline-flex items-center justify-center rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-violet-600 dark:hover:bg-violet-500"
                                >
                                    {bidSubmitting
                                        ? "Submitting…"
                                        : "Submit bid"}
                                </button>
                            </form>
                        )}
                    </section>

                    <section className="mt-10">
                        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                            Bid history
                        </h2>
                        <p className="mt-1 text-xs text-zinc-500">
                            Newest bids are usually listed first.
                        </p>
                        <ul className="mt-4 divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                            {bids.length === 0 ? (
                                <li className="px-4 py-6 text-sm text-zinc-500">
                                    No bids yet.
                                </li>
                            ) : (
                                bids.map((b) => (
                                    <li
                                        key={idStr(b._id)}
                                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <span className="font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                                                {b.amount !== undefined
                                                    ? formatIdr(b.amount)
                                                    : "—"}
                                            </span>
                                            <p className="mt-0.5 truncate text-xs text-zinc-600 dark:text-zinc-400">
                                                {b.bidderName?.trim()
                                                    ? b.bidderName.trim()
                                                    : "Bidder"}
                                            </p>
                                        </div>
                                        <span className="shrink-0 text-xs text-zinc-500">
                                            {b.bidTime
                                                ? new Date(
                                                      b.bidTime
                                                  ).toLocaleString("en-US")
                                                : ""}
                                        </span>
                                    </li>
                                ))
                            )}
                        </ul>
                    </section>

                    <p className="mt-8 text-center text-sm text-zinc-500">
                        {sessionUser ? (
                            <>Signed in as {sessionUser.name || sessionUser.email}.</>
                        ) : (
                            <>
                                Want to bid?{" "}
                                <Link
                                    href="/login"
                                    className="text-violet-600 hover:underline dark:text-violet-400"
                                >
                                    Sign in
                                </Link>{" "}
                                or{" "}
                                <Link
                                    href="/register"
                                    className="text-violet-600 hover:underline dark:text-violet-400"
                                >
                                    create a buyer account
                                </Link>
                                .
                            </>
                        )}
                    </p>
                </motion.article>
            ) : null}
        </main>
    );
}
