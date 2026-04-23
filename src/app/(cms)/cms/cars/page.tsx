"use client";

import {
    CarImageThumb,
    firstCarImageUrl
} from "@/components/car-image-thumb";
import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsList, idStr } from "@/lib/api/cms-client";
import { labelStatusMobil } from "@/lib/labels";
import Link from "next/link";
import { useEffect, useState } from "react";

type CarRow = {
    _id?: string;
    title?: string;
    brand?: string;
    model?: string;
    year?: number;
    status?: string;
    sellerId?: string;
    startingPrice?: number;
    images?: string[];
};

export default function CmsCarsPage() {
    const [rows, setRows] = useState<CarRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await cmsList<CarRow>("/api/cars");
                if (!cancelled) {
                    setRows(data);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof CmsApiError
                            ? e.message
                            : "Failed to load cars"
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
                        Cars
                    </h1>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        Cars must be approved before they can be auctioned.
                    </p>
                </div>
                <Link
                    href="/cms/cars/new"
                    className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
                >
                    + New car
                </Link>
            </div>

            {error && (
                <div className="mt-6">
                    <CmsAlert type="error">{error}</CmsAlert>
                </div>
            )}

            <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full min-w-[800px] text-left text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
                        <tr>
                            <th className="px-4 py-3 font-medium w-24">
                                Photo
                            </th>
                            <th className="px-4 py-3 font-medium">Title</th>
                            <th className="px-4 py-3 font-medium">Brand / model</th>
                            <th className="px-4 py-3 font-medium">Year</th>
                            <th className="px-4 py-3 font-medium">Starting price</th>
                            <th className="px-4 py-3 font-medium">Status</th>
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
                                    No cars yet
                                </td>
                            </tr>
                        ) : (
                            rows.map((c, rowIdx) => {
                                const cid = idStr(c._id);
                                const thumb = firstCarImageUrl(c.images);
                                return (
                                    <tr key={cid} className="bg-white dark:bg-zinc-950">
                                        <td className="px-4 py-2 align-middle">
                                            <CarImageThumb
                                                src={thumb}
                                                alt={c.title ?? "Car"}
                                                priority={
                                                    rowIdx === 0 &&
                                                    Boolean(thumb)
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            {c.title}
                                        </td>
                                        <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                                            {c.brand} {c.model}
                                        </td>
                                        <td className="px-4 py-3">{c.year}</td>
                                        <td className="px-4 py-3 tabular-nums">
                                            {c.startingPrice?.toLocaleString("en-US")}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
                                                {labelStatusMobil(c.status)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/cms/cars/${cid}`}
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
