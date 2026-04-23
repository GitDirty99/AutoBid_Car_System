"use client";

import { CmsCarImagesField } from "@/components/cms/cms-car-images-field";
import { CmsAlert } from "@/components/cms/cms-alert";
import { CmsApiError, cmsJson, cmsList, idStr } from "@/lib/api/cms-client";
import { labelPeran, labelStatusMobil } from "@/lib/labels";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type UserRow = { _id?: string; name?: string; email?: string; role?: string };

const STATUSES = ["pending", "approved"] as const;

export default function CmsCarNewPage() {
    const router = useRouter();
    const [sellers, setSellers] = useState<UserRow[]>([]);
    const [sellerId, setSellerId] = useState("");
    const [title, setTitle] = useState("");
    const [brand, setBrand] = useState("");
    const [model, setModel] = useState("");
    const [year, setYear] = useState<number>(2024);
    const [condition, setCondition] = useState("good");
    const [description, setDescription] = useState("");
    const [startingPrice, setStartingPrice] = useState<number>(0);
    const [images, setImages] = useState<string[]>([]);
    const [status, setStatus] = useState<string>("pending");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const users = await cmsList<UserRow>("/api/users");
                if (cancelled) {
                    return;
                }
                const sel = users.filter(
                    (u) => u.role === "seller" || u.role === "admin"
                );
                setSellers(sel);
                if (sel[0]?._id) {
                    setSellerId(idStr(sel[0]._id));
                }
            } catch {
                /* daftar seller opsional */
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await cmsJson("/api/cars", {
                method: "POST",
                body: JSON.stringify({
                    sellerId,
                    title,
                    brand,
                    model,
                    year: Number(year),
                    condition,
                    description,
                    startingPrice: Number(startingPrice),
                    images: images.map((s) => s.trim()).filter(Boolean),
                    status
                })
            });
            router.push("/cms/cars");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof CmsApiError ? err.message : "Could not save"
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mx-auto max-w-xl">
            <Link
                href="/cms/cars"
                className="text-sm text-violet-600 hover:underline dark:text-violet-400"
            >
                ← Car list
            </Link>
            <h1 className="mt-4 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                New car
            </h1>

            <form
                onSubmit={onSubmit}
                className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
            >
                {error && <CmsAlert type="error">{error}</CmsAlert>}
                <label className="flex flex-col gap-1 text-sm">
                    <span className="font-medium">Penjual</span>
                    <select
                        required
                        value={sellerId}
                        onChange={(e) => setSellerId(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                    >
                        {sellers.map((u) => (
                            <option key={idStr(u._id)} value={idStr(u._id)}>
                                {u.name} ({u.email}) — {labelPeran(u.role ?? "")}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    <span className="font-medium">Title</span>
                    <input
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                    />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Brand</span>
                        <input
                            required
                            value={brand}
                            onChange={(e) => setBrand(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Model</span>
                        <input
                            required
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Year</span>
                        <input
                            type="number"
                            required
                            value={year}
                            onChange={(e) =>
                                setYear(Number.parseInt(e.target.value, 10))
                            }
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">Condition</span>
                        <input
                            required
                            value={condition}
                            onChange={(e) => setCondition(e.target.value)}
                            className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                            placeholder="e.g. good, excellent"
                        />
                    </label>
                </div>
                <label className="flex flex-col gap-1 text-sm">
                    <span className="font-medium">Description</span>
                    <textarea
                        required
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    <span className="font-medium">Starting price (IDR)</span>
                    <input
                        type="number"
                        required
                        min={0}
                        value={startingPrice}
                        onChange={(e) =>
                            setStartingPrice(Number.parseInt(e.target.value, 10))
                        }
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                    />
                </label>
                <CmsCarImagesField
                    images={images}
                    onChange={setImages}
                    uploadDisabled={loading || sellers.length === 0}
                />
                <label className="flex flex-col gap-1 text-sm">
                    <span className="font-medium">Status</span>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-900"
                    >
                        {STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {labelStatusMobil(s)}
                            </option>
                        ))}
                    </select>
                </label>
                <button
                    type="submit"
                    disabled={loading || sellers.length === 0}
                    className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-60"
                >
                    {loading ? "Saving…" : "Save"}
                </button>
            </form>
        </div>
    );
}
