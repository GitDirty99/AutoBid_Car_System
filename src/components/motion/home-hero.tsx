"use client";

import {
    clearSession,
    getStoredUser,
    isAdminUser,
    type SessionUser
} from "@/lib/auth/session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const ease = [0.22, 1, 0.36, 1] as const;

export function HomeHero() {
    const router = useRouter();
    const reduceMotion = useReducedMotion();
    const t = reduceMotion ? 0 : 0.45;
    const stagger = reduceMotion ? 0 : 0.08;
    const [user, setUser] = useState<SessionUser | null>(null);

    const refresh = useCallback(() => {
        setUser(getStoredUser());
    }, []);

    useEffect(() => {
        queueMicrotask(() => {
            refresh();
        });
        window.addEventListener("autobid-auth-changed", refresh);
        return () => window.removeEventListener("autobid-auth-changed", refresh);
    }, [refresh]);

    const logout = () => {
        clearSession();
        setUser(null);
        router.push("/");
        router.refresh();
    };

    return (
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-12 sm:px-6">
            <motion.section
                className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-zinc-50 to-white px-6 py-10 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950 sm:px-10 sm:py-14"
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: t, ease }}
            >
                <motion.p
                    className="text-sm font-medium uppercase tracking-wider text-violet-600 dark:text-violet-400"
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: t * 0.85, delay: stagger, ease }}
                >
                    Autobid Car System
                </motion.p>
                <motion.h1
                    className="mt-2 max-w-xl text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl"
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: t * 0.85, delay: stagger * 2, ease }}
                >
                    Car auctions for sellers, buyers, and admins.
                </motion.h1>
                <motion.p
                    className="mt-4 max-w-2xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400"
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: t * 0.85, delay: stagger * 3, ease }}
                >
                    {user ? (
                        <>
                            Signed in as{" "}
                            <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                {user.name || user.email}
                            </span>
                            . Browse cars and auctions below.
                        </>
                    ) : (
                        <>
                            Browse cars and auctions without signing in. Sign in
                            as a seller or buyer; admins use the CMS panel.
                        </>
                    )}
                </motion.p>
                <motion.div
                    className="mt-8 flex flex-wrap gap-3"
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: t * 0.85, delay: stagger * 4, ease }}
                >
                    <motion.div
                        whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                    >
                        <Link
                            href="/cars"
                            className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                        >
                            Car catalog
                        </Link>
                    </motion.div>
                    <motion.div
                        whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                    >
                        <Link
                            href="/auctions"
                            className="inline-flex items-center justify-center rounded-xl border border-violet-300 bg-violet-50 px-5 py-2.5 text-sm font-medium text-violet-900 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-100 dark:hover:bg-violet-950/70"
                        >
                            Auctions
                        </Link>
                    </motion.div>
                    {!user ? (
                        <>
                            <motion.div
                                whileHover={
                                    reduceMotion ? undefined : { scale: 1.02 }
                                }
                                whileTap={
                                    reduceMotion ? undefined : { scale: 0.98 }
                                }
                            >
                                <Link
                                    href="/register"
                                    className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
                                >
                                    Register
                                </Link>
                            </motion.div>
                            <motion.div
                                whileHover={
                                    reduceMotion ? undefined : { scale: 1.02 }
                                }
                                whileTap={
                                    reduceMotion ? undefined : { scale: 0.98 }
                                }
                            >
                                <Link
                                    href="/login"
                                    className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
                                >
                                    Sign in
                                </Link>
                            </motion.div>
                        </>
                    ) : (
                        <motion.div
                            whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                        >
                            <button
                                type="button"
                                onClick={logout}
                                className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
                            >
                                Sign out
                            </button>
                        </motion.div>
                    )}
                    {(!user || isAdminUser(user)) && (
                        <motion.div
                            whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                        >
                            <Link
                                href="/cms"
                                className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
                            >
                                CMS (admin)
                            </Link>
                        </motion.div>
                    )}
                </motion.div>
            </motion.section>
        </main>
    );
}
