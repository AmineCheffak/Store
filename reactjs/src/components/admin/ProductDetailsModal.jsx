import { useEffect } from "react";
import { Package, X } from "lucide-react";
import { formatPrice } from "@/utils/Adminhelpers";
import { Thumb } from "@/components/Ui";

function getImages(images) {
    if (!Array.isArray(images)) {
        return [];
    }
    return images
        .map((image) => typeof image === "string" ? image : image?.url ?? image?.src)
        .filter(Boolean);
}

export default function ProductDetailsModal({ product, onClose }) {
    const images = getImages(product.images);
    const status = product.STATUS ?? product.status ?? "—";

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
            role="presentation"
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-details-title"
                onClick={(event) => event.stopPropagation()}
                className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-xl"
            >
                <div className="flex items-start justify-between border-b border-zinc-100 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
                            <Package size={20} />
                        </div>
                        <div>
                            <h2 id="product-details-title" className="text-xl font-semibold text-zinc-950">
                                Product details
                            </h2>
                            <p className="font-mono text-xs text-zinc-500">{product.id}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close product details"
                        className="rounded-md p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-950"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                    <div>
                        {images.length > 0 ? (
                            <>
                                <div className="flex h-64 items-center justify-center rounded-xl bg-zinc-50 p-4">
                                    <img
                                        src={images[0]}
                                        alt={product.name}
                                        className="max-h-full max-w-full object-contain"
                                    />
                                </div>
                                {images.length > 1 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {images.slice(1).map((image, index) => (
                                            <Thumb
                                                key={`${image}-${index}`}
                                                src={image}
                                                alt={`${product.name} image ${index + 2}`}
                                                size="h-14 w-14"
                                            />
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-xl bg-zinc-50 text-zinc-400">
                                <Package size={32} />
                                <span className="text-sm">No product images</span>
                            </div>
                        )}
                    </div>

                    <div>
                        <h3 className="text-2xl font-semibold text-zinc-950">{product.name || "Unnamed product"}</h3>
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-600">
                            {product.description || "No description available."}
                        </p>

                        <dl className="mt-6 grid grid-cols-2 gap-4">
                            <div className="rounded-lg bg-zinc-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-zinc-500">Price</dt>
                                <dd className="mt-1 font-semibold text-zinc-950">{formatPrice(product.price)}</dd>
                            </div>
                            <div className="rounded-lg bg-zinc-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-zinc-500">Stock</dt>
                                <dd className="mt-1 font-semibold text-zinc-950">{product.stock ?? 0}</dd>
                            </div>
                            <div className="rounded-lg bg-zinc-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-zinc-500">Category</dt>
                                <dd className="mt-1 font-semibold text-zinc-950">{product.category || "—"}</dd>
                            </div>
                            <div className="rounded-lg bg-zinc-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-zinc-500">Status</dt>
                                <dd className="mt-1 font-semibold text-zinc-950">{status}</dd>
                            </div>
                        </dl>
                    </div>
                </div>

                <div className="flex justify-end border-t border-zinc-100 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                    >
                        Close
                    </button>
                </div>
            </section>
        </div>
    );
}
