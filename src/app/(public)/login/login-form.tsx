"use client";

import type { LoginApiBody } from "@/lib/auth/login-response";
import { isLoginSuccess } from "@/lib/auth/login-response";
import { normalizeLoginUser } from "@/lib/auth/normalize-login-user";
import { saveSession } from "@/lib/auth/session";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

function safeNextPath(raw: string | null): string | null {
    if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
        return null;
    }
    return raw;
}

export function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const reduceMotion = useReducedMotion();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const justRegistered = searchParams.get("registered") === "1";
    const nextParam = safeNextPath(searchParams.get("next"));

    const redirectAfterLogin = useCallback(
        (role: string) => {
            const next = nextParam;
            if (role === "admin") {
                router.push("/cms");
                router.refresh();
                return;
            }
            if (next && next !== "/cms") {
                router.push(next);
                router.refresh();
                return;
            }
            router.push("/");
            router.refresh();
        },
        [router, nextParam]
    );

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const body = (await res.json()) as LoginApiBody;
            if (!isLoginSuccess(body)) {
                setError(body.message ?? "Sign-in failed");
                return;
            }
            const u = normalizeLoginUser(body.data.user);
            if (!u) {
                setError("Could not read account data. Try again.");
                return;
            }
            saveSession(body.data.token, {
                _id: u.id,
                name: u.name,
                email: u.email,
                role: u.role,
                createdAt: u.createdAt,
                updatedAt: u.updatedAt
            });
            redirectAfterLogin(u.role);
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <motion.div
            className="mx-auto w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:p-8"
            initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
                duration: reduceMotion ? 0 : 0.45,
                ease: [0.22, 1, 0.36, 1]
            }}
        >
            <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                Sign in
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Enter your email and password to continue.
            </p>
            {justRegistered && (
                <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                    Your account is ready. Sign in with the password you chose.
                </p>
            )}
            <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        Email
                    </span>
                    <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-violet-500/30 focus:border-violet-500 focus:ring-4 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                </label>
                <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        Password
                    </span>
                    <input
                        type="password"
                        name="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-violet-500/30 focus:border-violet-500 focus:ring-4 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                </label>
                <AnimatePresence mode="wait">
                    {error && (
                        <motion.p
                            key={error}
                            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200"
                            role="alert"
                            initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: reduceMotion ? 0 : 0.2 }}
                        >
                            {error}
                        </motion.p>
                    )}
                </AnimatePresence>
                <motion.button
                    type="submit"
                    disabled={loading}
                    className="mt-2 inline-flex items-center justify-center rounded-xl bg-zinc-900 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-violet-600 dark:hover:bg-violet-500"
                    whileTap={reduceMotion || loading ? undefined : { scale: 0.98 }}
                >
                    {loading ? "Signing in…" : "Sign in"}
                </motion.button>
            </form>
            <p className="mt-5 text-center text-sm text-zinc-600 dark:text-zinc-400">
                New here?{" "}
                <Link
                    href={
                        nextParam
                            ? `/register?next=${encodeURIComponent(nextParam)}`
                            : "/register"
                    }
                    className="font-medium text-violet-600 hover:underline dark:text-violet-400"
                >
                    Create an account
                </Link>
                <span className="mx-1 text-zinc-400">·</span>
                Open to buyers and sellers. Staff admin accounts are added
                separately.
            </p>
            <p className="mt-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
                <Link href="/" className="text-violet-600 hover:underline dark:text-violet-400">
                    ← Back to home
                </Link>
            </p>
        </motion.div>
    );
}
