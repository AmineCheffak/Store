import { ArrowLeft, ShoppingCart } from "lucide-react";
import { Link } from "react-router-dom";
import { formatPrice } from "@/utils/Adminhelpers";
import { getProductStock, hasUnavailableStock } from "@/utils/cartInventory";

export default function ProductInformation({ product, onAddToCart }) {
    const stock = getProductStock(product);
    const unavailable = hasUnavailableStock(product);

    return (
        <div className="flex flex-col">
            <Link
                to="/"
                className="inline-flex w-fit items-center gap-2 text-sm text-zinc-500 transition hover:text-zinc-950"
            >
                <ArrowLeft size={16} />
                Back to store
            </Link>

            {product.category && (
                <p className="mt-8 text-sm font-medium uppercase tracking-wide text-zinc-500">
                    {product.category}
                </p>
            )}
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
                {product.name || product.title || "Product"}
            </h1>
            <p className="mt-5 text-3xl font-semibold text-zinc-950">
                {formatPrice(product.price)}
            </p>
            <p className="mt-6 whitespace-pre-line text-base leading-7 text-zinc-600">
                {product.description || "No description available."}
            </p>

            <div className="mt-6 flex items-center gap-2 text-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${unavailable ? "bg-red-500" : "bg-emerald-500"}`} />
                <span className={unavailable ? "text-red-600" : "text-zinc-600"}>
                    {stock === null ? "Stock unavailable" : unavailable ? "Out of stock" : `${stock} in stock`}
                </span>
            </div>

            <button
                type="button"
                onClick={() => onAddToCart(product)}
                disabled={unavailable}
                className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-zinc-950 px-6 text-sm font-medium text-white transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-zinc-300"
            >
                <ShoppingCart size={18} />
                {unavailable ? "Unavailable" : "Add to Cart"}
            </button>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-zinc-200 pt-6 text-sm">
                <div>
                    <dt className="text-zinc-500">Product ID</dt>
                    <dd className="mt-1 break-all font-medium text-zinc-900">{product.id}</dd>
                </div>
                <div>
                    <dt className="text-zinc-500">Category</dt>
                    <dd className="mt-1 font-medium text-zinc-900">{product.category || "—"}</dd>
                </div>
            </dl>
        </div>
    );
}
