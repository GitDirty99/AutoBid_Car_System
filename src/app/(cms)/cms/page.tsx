"use client";

import { cmsList } from "@/lib/api/cms-client";
import { getStoredUserSnapshot } from "@/lib/auth/session";
import { labelPeran } from "@/lib/labels";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

type Counts = {
    users: number;
    cars: number;
    auctions: number;
    bids: number;
};

export default function CmsDashboardPage() {
    const reduceMotion = useReducedMotion();
    const user = getStoredUserSnapshot();
    const [counts, setCounts] = useState<Counts | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [users, cars, auctions, bids] = await Promise.all([
                    cmsList<unknown>("/api/users"),
                    cmsList<unknown>("/api/cars"),
                    cmsList<unknown>("/api/auctions"),
                    cmsList<unknown>("/api/bids")
                ]);
                if (!cancelled) {
                    setCounts({
                        users: users.length,
                        cars: cars.length,
                        auctions: auctions.length,
                        bids: bids.length
                    });
                }
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof Error ? e.message : "Failed to load summary"
                    );
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const cards: { label: string; value: number | "—"; href: string }[] =
        counts
            ? [
                  { label: "Users", value: counts.users, href: "/cms/users" },
                  { label: "Cars", value: counts.cars, href: "/cms/cars" },
                  {
                      label: "Auctions",
                      value: counts.auctions,
                      href: "/cms/auctions"
                  },
                  {
                      label: "Bids",
                      value: counts.bids,
                      href: "/cms/bids"
                  }
              ]
            : [
                  { label: "Users", value: "—", href: "/cms/users" },
                  { label: "Cars", value: "—", href: "/cms/cars" },
                  { label: "Auctions", value: "—", href: "/cms/auctions" },
                  { label: "Bids", value: "—", href: "/cms/bids" }
              ];

    return (
        <motion.div
            className="mx-auto max-w-4xl"
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.42, ease }}
        >
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                Admin dashboard
            </h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
                Manage users, cars, auctions, and bids in one place.
            </p>
            {user && (
                <motion.div
                    className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.35,
                        delay: reduceMotion ? 0 : 0.06,
                        ease
                    }}
                >
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {user.name || user.email}
                    </p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {user.email}
                    </p>
                    <p className="mt-2 text-xs uppercase tracking-wide text-violet-600 dark:text-violet-400">
                        {labelPeran(user.role)}
                    </p>
                </motion.div>
            )}

            {error && (
                <p className="mt-6 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
                    {error}
                </p>
            )}

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((c, i) => (
                    <motion.div
                        key={c.label}
                        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.35,
                            delay: reduceMotion ? 0 : 0.05 * i,
                            ease
                        }}
                    >
                        <Link
                            href={c.href}
                            className="block rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-violet-700"
                        >
                            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                                {c.label}
                            </p>
                            <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
                                {c.value}
                            </p>
                        </Link>
                    </motion.div>
                ))}
            </div>

            <ul className="mt-10 list-inside list-disc space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                <li>
                    Cars stay pending until approved; only approved cars can be
                    auctioned.
                </li>
                <li>One car, one auction; schedule when you create the auction.</li>
                <li>
                    Bids are only allowed while the auction is open and within
                    dates; each bid must beat the current high offer.
                </li>
            </ul>
        </motion.div>
    );
}
