import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
    title: "Sign in"
};

export default function LoginPage() {
    return (
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
            <Suspense
                fallback={
                    <div className="text-sm text-zinc-500 dark:text-zinc-400">
                        Loading…
                    </div>
                }
            >
                <LoginForm />
            </Suspense>
        </main>
    );
}
