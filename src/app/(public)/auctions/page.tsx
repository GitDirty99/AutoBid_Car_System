"use client";

import {
    CarImageThumb,
    firstCarImageUrl
} from "@/components/car-image-thumb";
import { formatIdr } from "@/lib/format";
import { idStr } from "@/lib/api/id";
import { PublicApiError, publicList } from "@/lib/api/public-api";
import { labelStatusLelang } from "@/lib/labels";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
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

type CarShort = { _id?: string; title?: string; images?: string[] };

function LelangInner() {
    const reduceMotion = useReducedMotion();
    const router = useRouter();
    const searchParams = useSearchParams();
    const filter = searchParams.get("status") ?? "";
    const [rows, setRows] = useState<Auction[]>([]);
    const [cars, setCars] = useState<CarShort[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const q =
                filter === "open" || filter === "closed"
                    ? `?status=${filter}`
                    : "";
            const [data, carData] = await Promise.all([
                publicList<Auction>(`/api/auctions${q}`),
                publicList<CarShort>("/api/cars")
            ]);
            setRows(data);
            setCars(carData);
        } catch (e) {
            setError(
                e instanceof PublicApiError
                    ? e.message
                    : "Failed to load auctions"
            );
        } finally {
            setLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        queueMicrotask(() => {
            void load();
        });
    }, [load]);

    function setStatus(v: string) {
        if (v === "") {
            router.push("/auctions");
        } else {
            router.push(`/auctions?status=${v}`);
        }
    }

    return (
        <main className="mx-auto max-w-5xl flex-1 px-4 py-10 sm:px-6">
            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
            >
                <div>
                    <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                        Auctions
                    </h1>
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                        Browse schedules, cars on offer, and current high bids.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {[
                        { v: "", label: "All" },
                        { v: "open", label: "Open" },
                        { v: "closed", label: "Closed" }
                    ].map(({ v, label }) => (
                        <button
                            key={v || "all"}
                            type="button"
                            onClick={() => setStatus(v)}
                            className={
                                filter === v
                                    ? "rounded-lg bg-violet-600 px-3 py-1.5 text-sm text-white"
                                    : "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 dark:border-zinc-600 dark:text-zinc-300"
                            }
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </motion.div>

            {error && (
                <p className="mt-6 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
                    {error}
                </p>
            )}

            <ul className="mt-8 space-y-3">
                {loading ? (
                    <li className="text-sm text-zinc-500">Loading…</li>
                ) : rows.length === 0 ? (
                    <li className="text-sm text-zinc-500">No auctions yet.</li>
                ) : (
                    rows.map((a, i) => {
                        const aid = idStr(a._id);
                        const car = cars.find((c) => idStr(c._id) === a.carId);
                        const cover = firstCarImageUrl(car?.images);
                        const carTitle = car?.title ?? "Car";
                        return (
                            <motion.li
                                key={aid}
                                initial={
                                    reduceMotion ? false : { opacity: 0, y: 6 }
                                }
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    delay: reduceMotion ? 0 : i * 0.03
                                }}
                            >
                                <Link
                                    href={`/auctions/${aid}`}
                                    className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-violet-700"
                                >
                                    <CarImageThumb
                                        src={cover}
                                        alt={carTitle}
                                        className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
                                        sizes="112px"
                                        priority={i === 0 && Boolean(cover)}
                                    />
                                    <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span
                                            className={
                                                a.status === "open"
                                                    ? "rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                                                    : "rounded-md bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200"
                                            }
                                        >
                                            {labelStatusLelang(a.status)}
                                        </span>
                                        <span className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                                            High bid:{" "}
                                            {a.currentHighestBid !== undefined
                                                ? formatIdr(a.currentHighestBid)
                                                : "—"}
                                        </span>
                                    </div>
                                    <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                                        {carTitle}
                                    </p>
                                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                        {a.startDate
                                            ? new Date(
                                                  a.startDate
                                              ).toLocaleString("en-US")
                                            : "—"}{" "}
                                        —{" "}
                                        {a.endDate
                                            ? new Date(
                                                  a.endDate
                                              ).toLocaleString("en-US")
                                            : "—"}
                                    </p>
                                    {a.status === "closed" &&
                                        (a.winnerName ||
                                            (a.winnerUserId &&
                                                a.winnerUserId.length > 0)) && (
                                            <p className="mt-1 text-xs font-medium text-violet-700 dark:text-violet-400">
                                                Winner:{" "}
                                                {a.winnerName ?? "Recorded"}
                                            </p>
                                        )}
                                    </div>
                                </Link>
                            </motion.li>
                        );
                    })
                )}
            </ul>
        </main>
    );
}

export default function LelangCatalogPage() {
    return (
        <Suspense
            fallback={
                <div className="p-10 text-sm text-zinc-500">Loading auctions…</div>
            }
        >
            <LelangInner />
        </Suspense>
    );
}
