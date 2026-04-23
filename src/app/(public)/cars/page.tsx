"use client";

import {
    CarImageThumb,
    firstCarImageUrl
} from "@/components/car-image-thumb";
import { formatIdr } from "@/lib/format";
import { idStr } from "@/lib/api/id";
import { PublicApiError, publicList } from "@/lib/api/public-api";
import { labelStatusMobil } from "@/lib/labels";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

type Car = {
    _id?: string;
    title?: string;
    brand?: string;
    model?: string;
    year?: number;
    status?: string;
    startingPrice?: number;
    images?: string[];
};

export default function MobilCatalogPage() {
    const reduceMotion = useReducedMotion();
    const [cars, setCars] = useState<Car[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await publicList<Car>("/api/cars");
                if (!cancelled) {
                    setCars(data);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof PublicApiError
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
        <main className="mx-auto max-w-5xl flex-1 px-4 py-10 sm:px-6">
            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.35 }}
            >
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                    Car catalog
                </h1>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    Public listings; auctions only include approved cars.
                </p>
            </motion.div>

            {error && (
                <p className="mt-6 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
                    {error}
                </p>
            )}

            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                {loading ? (
                    <li className="col-span-full text-sm text-zinc-500">
                        Loading…
                    </li>
                ) : (
                    cars.map((c, i) => {
                        const cid = idStr(c._id);
                        const cover = firstCarImageUrl(c.images);
                        return (
                            <motion.li
                                key={cid}
                                initial={
                                    reduceMotion ? false : { opacity: 0, y: 8 }
                                }
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: reduceMotion ? 0 : 0.3,
                                    delay: reduceMotion ? 0 : i * 0.04
                                }}
                            >
                                <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                                    <CarImageThumb
                                        src={cover}
                                        alt={c.title ?? "Car"}
                                        className="aspect-video w-full overflow-hidden border-0 bg-zinc-100 dark:bg-zinc-800"
                                        sizes="(max-width: 640px) 100vw, 640px"
                                        priority={i === 0 && Boolean(cover)}
                                    />
                                    <div className="p-4">
                                    <div className="flex items-start justify-between gap-2">
                                        <h2 className="font-medium text-zinc-900 dark:text-zinc-100">
                                            {c.title}
                                        </h2>
                                        <span
                                            className={
                                                c.status === "approved"
                                                    ? "shrink-0 rounded-md bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                                                    : "shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                                            }
                                        >
                                            {labelStatusMobil(c.status)}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                        {c.brand} {c.model} · {c.year}
                                    </p>
                                    <p className="mt-2 text-sm font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
                                        {c.startingPrice !== undefined
                                            ? formatIdr(c.startingPrice)
                                            : "—"}
                                    </p>
                                    </div>
                                </div>
                            </motion.li>
                        );
                    })
                )}
            </ul>
        </main>
    );
}
