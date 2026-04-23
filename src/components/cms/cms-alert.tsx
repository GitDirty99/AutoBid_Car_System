"use client";

export function CmsAlert({
    type,
    children
}: {
    type: "error" | "success";
    children: React.ReactNode;
}) {
    const cls =
        type === "error"
            ? "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200"
            : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200";
    return (
        <div className={`rounded-lg px-3 py-2 text-sm ${cls}`} role="status">
            {children}
        </div>
    );
}
