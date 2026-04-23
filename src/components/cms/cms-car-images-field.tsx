"use client";

import { CmsImageKitUpload } from "@/components/cms/cms-imagekit-upload";
import Image from "next/image";
import { useState } from "react";

export function CmsCarImagesField({
    images,
    onChange,
    uploadDisabled
}: {
    images: string[];
    onChange: (next: string[]) => void;
    uploadDisabled?: boolean;
}) {
    const [urlDraft, setUrlDraft] = useState("");

    function addManualUrl() {
        const u = urlDraft.trim();
        if (!/^https?:\/\//i.test(u)) {
            return;
        }
        if (!images.includes(u)) {
            onChange([...images, u]);
        }
        setUrlDraft("");
    }

    return (
        <div className="flex flex-col gap-3">
            <div>
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    Photos
                </span>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    Add pictures from your phone or computer. You can upload
                    several; the first one is the main picture on listings.
                </p>
            </div>
            <CmsImageKitUpload
                disabled={uploadDisabled}
                onUploaded={(url) => onChange([...images, url])}
            />
            {images.length > 0 ? (
                <ul className="flex flex-wrap gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-700 dark:bg-zinc-900/50">
                    {images.map((url, i) => (
                        <li
                            key={`${i}-${url.slice(0, 48)}`}
                            className="relative h-20 w-28 overflow-hidden rounded-md border border-zinc-200 dark:border-zinc-600"
                        >
                            <Image
                                src={url}
                                alt=""
                                fill
                                sizes="112px"
                                className="object-cover"
                            />
                            <button
                                type="button"
                                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-zinc-900/80 text-sm leading-none text-white hover:bg-zinc-900"
                                aria-label={`Remove photo ${i + 1}`}
                                onClick={() =>
                                    onChange(images.filter((_, j) => j !== i))
                                }
                            >
                                ×
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    No photos yet — use Upload above.
                </p>
            )}
            <details className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50/80 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900/40">
                <summary className="cursor-pointer text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Already have a link? Add photo by URL (optional)
                </summary>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                    <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
                        <span className="text-zinc-600 dark:text-zinc-400">
                            HTTPS URL
                        </span>
                        <input
                            type="url"
                            value={urlDraft}
                            onChange={(e) => setUrlDraft(e.target.value)}
                            placeholder="https://…"
                            className="rounded-lg border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <button
                        type="button"
                        onClick={addManualUrl}
                        className="shrink-0 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                        Add URL
                    </button>
                </div>
                <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Only if the picture is already online somewhere. To upload a
                    new file, use the button above.
                </p>
            </details>
        </div>
    );
}
