"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
    clearSession,
    getStoredUser,
    isAdminUser,
    type SessionUser
} from "@/lib/auth/session";

export function SiteHeader() {
    const pathname = usePathname();
    const router = useRouter();
    const reduceMotion = useReducedMotion();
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
        <motion.header
            className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90"
            initial={reduceMotion ? false : { y: -12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
                duration: reduceMotion ? 0 : 0.4,
                ease: [0.22, 1, 0.36, 1]
            }}
        >
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
                <Link
                    href="/"
                    className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
                >
                    Autobid
                </Link>
                <nav className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:gap-x-4">
                    <Link
                        href="/"
                        className={
                            pathname === "/"
                                ? "font-medium text-zinc-900 dark:text-zinc-50"
                                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        }
                    >
                        Home
                    </Link>
                    <Link
                        href="/cars"
                        className={
                            pathname.startsWith("/cars")
                                ? "font-medium text-zinc-900 dark:text-zinc-50"
                                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        }
                    >
                        Cars
                    </Link>
                    <Link
                        href="/auctions"
                        className={
                            pathname.startsWith("/auctions")
                                ? "font-medium text-zinc-900 dark:text-zinc-50"
                                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        }
                    >
                        Auctions
                    </Link>
                    {user && isAdminUser(user) && (
                        <Link
                            href="/cms"
                            className={
                                pathname.startsWith("/cms")
                                    ? "font-medium text-violet-700 dark:text-violet-400"
                                    : "text-zinc-600 hover:text-violet-700 dark:text-zinc-400 dark:hover:text-violet-400"
                            }
                        >
                            CMS
                        </Link>
                    )}
                    {user && (
                        <Link
                            href="/my-bids"
                            className={
                                pathname.startsWith("/my-bids")
                                    ? "font-medium text-zinc-900 dark:text-zinc-50"
                                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                            }
                        >
                            My bids
                        </Link>
                    )}
                    {user ? (
                        <div className="flex items-center gap-3">
                            <span className="hidden max-w-[10rem] truncate text-zinc-500 dark:text-zinc-400 sm:inline">
                                {user.name || user.email}
                            </span>
                            <button
                                type="button"
                                onClick={logout}
                                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
                            >
                                Sign out
                            </button>
                        </div>
                    ) : (
                        <span className="flex items-center gap-2">
                            <Link
                                href="/register"
                                className={
                                    pathname === "/register"
                                        ? "font-medium text-zinc-900 dark:text-zinc-50"
                                        : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                                }
                            >
                                Register
                            </Link>
                            <Link
                                href="/login"
                                className={
                                    pathname === "/login"
                                        ? "font-medium text-zinc-900 dark:text-zinc-50"
                                        : "rounded-lg bg-zinc-900 px-3 py-1.5 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                                }
                            >
                                Sign in
                            </Link>
                        </span>
                    )}
                </nav>
            </div>
        </motion.header>
    );
}
