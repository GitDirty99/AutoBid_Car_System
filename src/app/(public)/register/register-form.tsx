"use client";

import type { LoginApiBody } from "@/lib/auth/login-response";
import { isLoginSuccess } from "@/lib/auth/login-response";
import { normalizeLoginUser } from "@/lib/auth/normalize-login-user";
import { saveSession } from "@/lib/auth/session";
import { labelPeran } from "@/lib/labels";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const ROLES = ["buyer", "seller"] as const;

function safeNextPath(raw: string | null): string | null {
    if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
        return null;
    }
    return raw;
}

type RegisterApiBody =
    | { success: true; message?: string; data: unknown }
    | { success: false; message: string };

function isRegisterSuccess(body: RegisterApiBody): body is {
    success: true;
    message?: string;
    data: unknown;
} {
    return body.success === true;
}

export function RegisterForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const reduceMotion = useReducedMotion();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<(typeof ROLES)[number]>("buyer");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const nextParam = safeNextPath(searchParams.get("next"));

    const redirectAfterLogin = useCallback(
        (userRole: string) => {
            const next = nextParam;
            if (userRole === "admin") {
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
            const regRes = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password, role })
            });
            const regBody = (await regRes.json()) as RegisterApiBody;
            if (!isRegisterSuccess(regBody)) {
                setError(regBody.message ?? "Could not create account");
                return;
            }

            const loginRes = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const loginBody = (await loginRes.json()) as LoginApiBody;
            const loginRegisteredHref = nextParam
                ? `/login?registered=1&next=${encodeURIComponent(nextParam)}`
                : "/login?registered=1";

            if (!isLoginSuccess(loginBody)) {
                router.push(loginRegisteredHref);
                router.refresh();
                return;
            }
            const u = normalizeLoginUser(loginBody.data.user);
            if (!u) {
                router.push(loginRegisteredHref);
                router.refresh();
                return;
            }
            saveSession(loginBody.data.token, {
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
                Create an account
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Join as a buyer or seller. You will be signed in right after.
            </p>
            <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        Name
                    </span>
                    <input
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-violet-500/30 focus:border-violet-500 focus:ring-4 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                </label>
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
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-violet-500/30 focus:border-violet-500 focus:ring-4 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                </label>
                <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        I want to
                    </span>
                    <select
                        value={role}
                        onChange={(e) =>
                            setRole(e.target.value as (typeof ROLES)[number])
                        }
                        className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-violet-500/30 focus:border-violet-500 focus:ring-4 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                        {ROLES.map((r) => (
                            <option key={r} value={r}>
                                {labelPeran(r)}
                            </option>
                        ))}
                    </select>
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
                    {loading ? "Creating account…" : "Create account"}
                </motion.button>
            </form>
            <p className="mt-5 text-center text-sm text-zinc-600 dark:text-zinc-400">
                Already have an account?{" "}
                <Link
                    href={
                        nextParam
                            ? `/login?next=${encodeURIComponent(nextParam)}`
                            : "/login"
                    }
                    className="font-medium text-violet-600 hover:underline dark:text-violet-400"
                >
                    Sign in
                </Link>
            </p>
            <p className="mt-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
                <Link href="/" className="text-violet-600 hover:underline dark:text-violet-400">
                    ← Back to home
                </Link>
            </p>
        </motion.div>
    );
}
