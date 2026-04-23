"use client";

import {
    CarImageThumb,
    firstCarImageUrl
} from "@/components/car-image-thumb";
import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsList, idStr } from "@/lib/api/cms-client";
import { labelStatusLelang } from "@/lib/labels";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

type AuctionRow = {
    _id?: string;
    carId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    currentHighestBid?: number;
    createdByAdmin?: string;
    winnerUserId?: string;
    winnerName?: string;
};

type CarRow = { _id?: string; title?: string; images?: string[] };

function CmsAuctionsInner() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const statusQ = searchParams.get("status") ?? "";
    const [rows, setRows] = useState<AuctionRow[]>([]);
    const [cars, setCars] = useState<CarRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const q =
                statusQ === "open" || statusQ === "closed"
                    ? `?status=${statusQ}`
                    : "";
            const [data, carList] = await Promise.all([
                cmsList<AuctionRow>(`/api/auctions${q}`),
                cmsList<CarRow>("/api/cars")
            ]);
            setRows(data);
            setCars(carList);
        } catch (e) {
            setError(
                e instanceof CmsApiError ? e.message : "Failed to load auctions"
            );
        } finally {
            setLoading(false);
        }
    }, [statusQ]);

    useEffect(() => {
        queueMicrotask(() => {
            void load();
        });
    }, [load]);

    function setFilter(v: string) {
        if (v === "") {
            router.push("/cms/auctions");
        } else {
            router.push(`/cms/auctions?status=${v}`);
        }
    }

    return (
        <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                        Auctions
                    </h1>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        One car per auction; cars must be approved first.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={statusQ}
                        onChange={(e) => setFilter(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-900"
                    >
                        <option value="">All statuses</option>
                        <option value="open">Open</option>
                        <option value="closed">Closed</option>
                    </select>
                    <Link
                        href="/cms/auctions/new"
                        className="inline-flex rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
                    >
                        + New auction
                    </Link>
                </div>
            </div>

            {error && (
                <div className="mt-6">
                    <CmsAlert type="error">{error}</CmsAlert>
                </div>
            )}

            <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full min-w-[880px] text-left text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
                        <tr>
                            <th className="px-4 py-3 font-medium">Car</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium">Start</th>
                            <th className="px-4 py-3 font-medium">End</th>
                            <th className="px-4 py-3 font-medium">High bid</th>
                            <th className="px-4 py-3 font-medium">Winner</th>
                            <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {loading ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center">
                                    Loading…
                                </td>
                            </tr>
                        ) : rows.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center">
                                    No auctions
                                </td>
                            </tr>
                        ) : (
                            rows.map((a, rowIdx) => {
                                const aid = idStr(a._id);
                                const car = cars.find(
                                    (c) => idStr(c._id) === a.carId
                                );
                                const carTitle = car?.title ?? "Car";
                                const thumb = firstCarImageUrl(car?.images);
                                return (
                                    <tr key={aid} className="bg-white dark:bg-zinc-950">
                                        <td className="max-w-[18rem] px-4 py-2">
                                            <div className="flex items-center gap-3">
                                                <CarImageThumb
                                                    src={thumb}
                                                    alt={carTitle}
                                                    priority={
                                                        rowIdx === 0 &&
                                                        Boolean(thumb)
                                                    }
                                                />
                                                <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                                                    {carTitle}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
                                                {labelStatusLelang(a.status)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                                            {a.startDate
                                                ? new Date(
                                                      a.startDate
                                                  ).toLocaleString("en-US")
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                                            {a.endDate
                                                ? new Date(
                                                      a.endDate
                                                  ).toLocaleString("en-US")
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-3 tabular-nums">
                                            {a.currentHighestBid?.toLocaleString(
                                                "en-US"
                                            )}
                                        </td>
                                        <td className="max-w-[12rem] px-4 py-3 text-zinc-700 dark:text-zinc-300">
                                            {a.winnerName ? (
                                                <span className="font-medium">
                                                    {a.winnerName}
                                                </span>
                                            ) : a.winnerUserId ? (
                                                <span
                                                    className="text-xs text-zinc-500"
                                                    title={a.winnerUserId}
                                                >
                                                    ID only (no name)
                                                </span>
                                            ) : (
                                                "—"
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/cms/auctions/${aid}`}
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

export default function CmsAuctionsPage() {
    return (
        <Suspense
            fallback={
                <div className="p-8 text-sm text-zinc-500">Loading auctions…</div>
            }
        >
            <CmsAuctionsInner />
        </Suspense>
    );
}
