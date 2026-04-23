import Image from "next/image";

/** First usable image URL from stored car `images` array. */
export function firstCarImageUrl(
    images?: string[] | null
): string | undefined {
    if (!images?.length) {
        return undefined;
    }
    for (const raw of images) {
        const u = typeof raw === "string" ? raw.trim() : "";
        if (u.length > 0) {
            return u;
        }
    }
    return undefined;
}

type CarImageThumbProps = {
    src?: string | null;
    alt: string;
    /** Outer frame (size, radius, border). Include dimensions so `fill` works. */
    className?: string;
    /** Passed to `next/image` for responsive hints. */
    sizes?: string;
    /**
     * First visible / hero image: preloads for LCP (avoids lazy-load warning
     * for above-the-fold content).
     */
    priority?: boolean;
};

/**
 * Cover-style thumbnail via `next/image` (hosts must match `next.config` `remotePatterns`).
 */
export function CarImageThumb({
    src,
    alt,
    className = "h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800",
    sizes = "80px",
    priority = false
}: CarImageThumbProps) {
    return (
        <div className={`relative ${className}`}>
            {src ? (
                <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes={sizes}
                    className="object-cover"
                    priority={priority}
                />
            ) : (
                <div
                    className="flex size-full min-h-[3.5rem] items-center justify-center px-1 text-center text-[10px] text-zinc-400 dark:text-zinc-500"
                    aria-hidden
                >
                    No photo
                </div>
            )}
        </div>
    );
}
