"use client";

import { CmsMobileNav, CmsSidebarNav } from "@/components/cms/cms-nav";
import {
    clearSession,
    getStoredToken,
    getStoredUser,
    isAdminUser
} from "@/lib/auth/session";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function CmsGate({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [ready, setReady] = useState(false);
    const [allowed, setAllowed] = useState(false);

    useEffect(() => {
        const token = getStoredToken();
        const user = getStoredUser();
        if (!token || !isAdminUser(user)) {
            const next = encodeURIComponent(pathname || "/cms");
            router.replace(`/login?next=${next}`);
            queueMicrotask(() => {
                setReady(true);
                setAllowed(false);
            });
            return;
        }
        queueMicrotask(() => {
            setAllowed(true);
            setReady(true);
        });
    }, [router, pathname]);

    if (!ready) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
                Checking access…
            </div>
        );
    }

    if (!allowed) {
        return null;
    }

    return (
        <div className="flex min-h-0 flex-1">
            <aside className="hidden w-52 shrink-0 border-r border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50 sm:block">
                <div className="flex h-14 items-center border-b border-zinc-200 px-4 dark:border-zinc-800">
                    <span className="text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
                        CMS Autobid
                    </span>
                </div>
                <CmsSidebarNav />
                <div className="p-2">
                    <button
                        type="button"
                        onClick={() => {
                            clearSession();
                            router.push("/login");
                            router.refresh();
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                        Sign out
                    </button>
                </div>
            </aside>
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-14 items-center border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950 sm:hidden">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                        Admin panel
                    </span>
                </header>
                <CmsMobileNav />
                <div className="flex-1 overflow-auto p-4 sm:p-8">{children}</div>
            </div>
        </div>
    );
}
