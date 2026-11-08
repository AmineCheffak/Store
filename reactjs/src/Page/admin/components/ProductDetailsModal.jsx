import { useEffect } from "react";
import { Package, X } from "lucide-react";
import { formatPrice } from "../../../utils/Adminhelpers";
import { Thumb } from "../../../Component/Ui";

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
                className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl"
            >
                <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#febd69]/20 text-[#131921]">
                            <Package size={20} />
                        </div>
                        <div>
                            <h2 id="product-details-title" className="text-xl font-semibold text-[#131921]">
                                Product details
                            </h2>
                            <p className="font-mono text-xs text-gray-500">{product.id}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close product details"
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                    <div>
                        {images.length > 0 ? (
                            <>
                                <div className="flex h-64 items-center justify-center rounded-xl bg-gray-50 p-4">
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
                            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-xl bg-gray-50 text-gray-400">
                                <Package size={32} />
                                <span className="text-sm">No product images</span>
                            </div>
                        )}
                    </div>

                    <div>
                        <h3 className="text-2xl font-semibold text-gray-900">{product.name || "Unnamed product"}</h3>
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                            {product.description || "No description available."}
                        </p>

                        <dl className="mt-6 grid grid-cols-2 gap-4">
                            <div className="rounded-lg bg-gray-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-gray-500">Price</dt>
                                <dd className="mt-1 font-semibold text-[#131921]">{formatPrice(product.price)}</dd>
                            </div>
                            <div className="rounded-lg bg-gray-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-gray-500">Stock</dt>
                                <dd className="mt-1 font-semibold text-[#131921]">{product.stock ?? 0}</dd>
                            </div>
                            <div className="rounded-lg bg-gray-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-gray-500">Category</dt>
                                <dd className="mt-1 font-semibold text-[#131921]">{product.category || "—"}</dd>
                            </div>
                            <div className="rounded-lg bg-gray-50 p-3">
                                <dt className="text-xs uppercase tracking-wide text-gray-500">Status</dt>
                                <dd className="mt-1 font-semibold text-[#131921]">{status}</dd>
                            </div>
                        </dl>
                    </div>
                </div>

                <div className="flex justify-end border-t border-gray-100 px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg bg-[#131921] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#232f3e]"
                    >
                        Close
                    </button>
                </div>
            </section>
        </div>
    );
}
