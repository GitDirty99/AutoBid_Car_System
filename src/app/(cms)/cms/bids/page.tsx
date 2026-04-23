"use client";

import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsList, idStr } from "@/lib/api/cms-client";
import { labelStatusLelang } from "@/lib/labels";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

type BidRow = {
    _id?: string;
    auctionId?: string;
    userId?: string;
    amount?: number;
    bidTime?: string;
    bidderName?: string;
};

type AuctionOpt = { _id?: string; carId?: string; status?: string };

type CarOpt = { _id?: string; title?: string };

type UserOpt = { _id?: string; name?: string; email?: string };

function CmsBidsInner() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const auctionFilter = searchParams.get("auctionId") ?? "";
    const [rows, setRows] = useState<BidRow[]>([]);
    const [auctions, setAuctions] = useState<AuctionOpt[]>([]);
    const [cars, setCars] = useState<CarOpt[]>([]);
    const [users, setUsers] = useState<UserOpt[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const q =
                auctionFilter.trim() !== ""
                    ? `?auctionId=${encodeURIComponent(auctionFilter.trim())}`
                    : "";
            const data = await cmsList<BidRow>(`/api/bids${q}`);
            setRows(data);
        } catch (e) {
            setError(
                e instanceof CmsApiError ? e.message : "Failed to load bids"
            );
        } finally {
            setLoading(false);
        }
    }, [auctionFilter]);

    useEffect(() => {
        queueMicrotask(() => {
            void load();
        });
    }, [load]);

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

    function namaPebida(row: BidRow): string {
        const fromApi = row.bidderName?.trim();
        if (fromApi) {
            return fromApi;
        }
        const uid = row.userId;
        if (!uid) {
            return "—";
        }
        const u = users.find((x) => idStr(x._id) === uid);
        if (!u) {
            return "User";
        }
        return u.name?.trim() || u.email || "User";
    }

    function labelLelangUntukBid(auctionId: string | undefined): string {
        if (!auctionId) {
            return "—";
        }
        const a = auctions.find((x) => idStr(x._id) === auctionId);
        return a ? judulLelang(a) : "Auction";
    }

    function setAuctionIdFilter(v: string) {
        if (v === "") {
            router.push("/cms/bids");
        } else {
            router.push(`/cms/bids?auctionId=${encodeURIComponent(v)}`);
        }
    }

    return (
        <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                        Bids
                    </h1>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        Full bid history. Filter by auction if needed.
                    </p>
                </div>
                <label className="flex flex-col gap-1 text-sm sm:min-w-[240px]">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        Filter by auction
                    </span>
                    <select
                        value={auctionFilter}
                        onChange={(e) => setAuctionIdFilter(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                    >
                        <option value="">All auctions</option>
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
                            <th className="px-4 py-3 font-medium">Auction</th>
                            <th className="px-4 py-3 font-medium">Bidder</th>
                            <th className="px-4 py-3 font-medium">Amount</th>
                            <th className="px-4 py-3 font-medium">Time</th>
                            <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {loading ? (
                            <tr>
                                <td colSpan={5} className="px-4 py-8 text-center">
                                    Loading…
                                </td>
                            </tr>
                        ) : rows.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-4 py-8 text-center">
                                    No bids
                                </td>
                            </tr>
                        ) : (
                            rows.map((b) => {
                                const bid = idStr(b._id);
                                return (
                                    <tr key={bid} className="bg-white dark:bg-zinc-950">
                                        <td className="max-w-[14rem] truncate px-4 py-3 text-zinc-800 dark:text-zinc-200">
                                            {labelLelangUntukBid(b.auctionId)}
                                        </td>
                                        <td className="max-w-[12rem] truncate px-4 py-3 text-zinc-800 dark:text-zinc-200">
                                            {namaPebida(b)}
                                        </td>
                                        <td className="px-4 py-3 tabular-nums">
                                            {b.amount?.toLocaleString("en-US")}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                                            {b.bidTime
                                                ? new Date(
                                                      b.bidTime
                                                  ).toLocaleString("en-US")
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/cms/bids/${bid}`}
                                                className="text-violet-600 hover:underline dark:text-violet-400"
                                            >
                                                Detail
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

export default function CmsBidsPage() {
    return (
        <Suspense
            fallback={
                <div className="p-8 text-sm text-zinc-500">Loading bids…</div>
            }
        >
            <CmsBidsInner />
        </Suspense>
    );
}
