"use client";

import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsJson, cmsList, idStr } from "@/lib/api/cms-client";
import { getStoredUserSnapshot } from "@/lib/auth/session";
import { labelPeran, labelStatusLelang } from "@/lib/labels";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { datetimeLocalToIso, isoToDatetimeLocal } from "../auction-datetime";

type CarRow = {
    _id?: string;
    title?: string;
    status?: string;
};

type AuctionRow = { carId?: string };

type UserRow = { _id?: string; name?: string; email?: string; role?: string };

const STATUSES = ["open", "closed"] as const;

export default function CmsAuctionNewPage() {
    const router = useRouter();
    const admin = getStoredUserSnapshot();
    const [cars, setCars] = useState<CarRow[]>([]);
    const [auctions, setAuctions] = useState<AuctionRow[]>([]);
    const [users, setUsers] = useState<UserRow[]>([]);
    const [carId, setCarId] = useState("");
    const [status, setStatus] = useState<string>("open");
    const [currentHighestBid, setCurrentHighestBid] = useState<string>("");
    const [winnerUserId, setWinnerUserId] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [startLocal, setStartLocal] = useState(() =>
        isoToDatetimeLocal(new Date().toISOString())
    );
    const [endLocal, setEndLocal] = useState(() => {
        const end = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        return isoToDatetimeLocal(end.toISOString());
    });

    const takenCarIds = useMemo(() => {
        return new Set(
            auctions
                .map((a) => a.carId)
                .filter((x): x is string => typeof x === "string")
        );
    }, [auctions]);

    const availableCars = useMemo(() => {
        return cars.filter(
            (c) =>
                c.status === "approved" &&
                !takenCarIds.has(idStr(c._id))
        );
    }, [cars, takenCarIds]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [c, a, u] = await Promise.all([
                    cmsList<CarRow>("/api/cars"),
                    cmsList<AuctionRow>("/api/auctions"),
                    cmsList<UserRow>("/api/users")
                ]);
                if (cancelled) {
                    return;
                }
                setCars(c);
                setAuctions(a);
                setUsers(u);
                const first = c.find(
                    (x) =>
                        x.status === "approved" &&
                        !new Set(
                            a
                                .map((z) => z.carId)
                                .filter(Boolean) as string[]
                        ).has(idStr(x._id))
                );
                if (first?._id) {
                    setCarId(idStr(first._id));
                }
            } catch {
                /* */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        if (!admin?._id) {
            setError("Admin session expired — please sign in again.");
            return;
        }
        setLoading(true);
        try {
            const body: Record<string, unknown> = {
                carId,
                createdByAdmin: admin._id,
                startDate: datetimeLocalToIso(startLocal),
                endDate: datetimeLocalToIso(endLocal),
                status
            };
            const chb = currentHighestBid.trim();
            if (chb !== "") {
                body.currentHighestBid = Number.parseInt(chb, 10);
            }
            const w = winnerUserId.trim();
            if (w !== "") {
                body.winnerUserId = w;
            }
            await cmsJson("/api/auctions", {
                method: "POST",
                body: JSON.stringify(body)
            });
            router.push("/cms/auctions");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof CmsApiError ? err.message : "Could not create auction"
            );
        } finally {
            setLoading(false);
        }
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
                New auction
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Only <strong>approved</strong> cars that do not already have an
                auction.
            </p>

            <form
                onSubmit={onSubmit}
                className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
            >
                {error && <CmsAlert type="error">{error}</CmsAlert>}
                {availableCars.length === 0 && (
                    <CmsAlert type="error">
                        No cars are ready to auction. Approve cars under Cars or
                        add new data.
                    </CmsAlert>
                )}
                <label className="flex flex-col gap-1 text-sm">
                    <span className="font-medium">Car</span>
                    <select
                        required
                        value={carId}
                        onChange={(e) => setCarId(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                    >
                        {availableCars.map((c) => (
                            <option key={idStr(c._id)} value={idStr(c._id)}>
                                {c.title ?? "Car"}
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
                    <span className="font-medium">
                        Initial high bid (optional, leave empty = car starting
                        price)
                    </span>
                    <input
                        type="number"
                        min={0}
                        value={currentHighestBid}
                        onChange={(e) => setCurrentHighestBid(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        placeholder="Leave empty for default"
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
                        {users.map((u) => (
                            <option key={idStr(u._id)} value={idStr(u._id)}>
                                {u.name ?? u.email ?? "User"} ·{" "}
                                {labelPeran(u.role ?? "")}
                            </option>
                        ))}
                    </select>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        Usually leave empty. On the edit screen, closing an
                        auction without picking a winner assigns the top bidder
                        automatically.
                    </span>
                </label>
                <button
                    type="submit"
                    disabled={loading || availableCars.length === 0}
                    className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-60"
                >
                    {loading ? "Saving…" : "Create auction"}
                </button>
            </form>
        </div>
    );
}
