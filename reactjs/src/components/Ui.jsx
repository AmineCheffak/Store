import { useEffect, useState } from "react";
import { ImageOff, Loader2 } from "lucide-react";

export const inputClass =
    "mt-1.5 w-full rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200";

export function Spinner({ className = "h-4 w-4" }) {
    return <Loader2 className={`animate-spin ${className}`} />;
}

export function Thumb({ src, alt, size = "h-12 w-12" }) {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    if (!src || failed) {
        return (
            <div className={`${size} flex shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-400`}>
                <ImageOff size={18} />
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className={`${size} shrink-0 rounded-lg border border-zinc-200 bg-white object-cover`}
        />
    );
}

export function SkeletonRows({ rows = 6, cols = 5 }) {
    return (
        <div className="divide-y divide-gray-100">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex animate-pulse items-center gap-4 px-5 py-4">
                    <div className="h-12 w-12 rounded-lg bg-gray-200" />
                    <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/3 rounded bg-gray-200" />
                        <div className="h-3 w-1/5 rounded bg-gray-100" />
                    </div>
                    {Array.from({ length: cols - 2 }).map((__, j) => (
                        <div key={j} className="hidden h-3 w-16 rounded bg-gray-200 sm:block" />
                    ))}
                </div>
            ))}
        </div>
    );
}

export function EmptyState({ icon: Icon, text }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                <Icon size={26} />
            </div>
            <p className="text-sm text-gray-500">{text}</p>
        </div>
    );
}

export function StatCard({ icon: Icon, label, value, loading }) {
    return (
        <div className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
                <Icon size={20} />
            </div>
            <div>
                <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
                {loading ? (
                    <div className="mt-1 h-6 w-12 animate-pulse rounded bg-gray-200" />
                ) : (
                    <p className="text-2xl font-semibold text-zinc-950">{value}</p>
                )}
            </div>
        </div>
    );
}

export function StockBadge({ stock }) {
    const n = Number(stock);
    const style =
        n === 0
            ? "bg-red-50 text-red-700 ring-red-200"
            : n <= 10
              ? "bg-amber-50 text-amber-700 ring-amber-200"
              : "bg-green-50 text-green-700 ring-green-200";
    const label = n === 0 ? "Out of stock" : n <= 10 ? `Low (${n})` : n;
    return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs ring-1 ring-inset ${style}`}>{label}</span>;
}