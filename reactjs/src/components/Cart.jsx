

import { getProductStock, hasUnavailableStock } from "@/utils/cartInventory";
import { Link } from "react-router-dom";

export default function Cart({ product, onClick }) {
    const stock = getProductStock(product);
    const outOfStock = hasUnavailableStock(product);

    return (
        <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition duration-200 hover:border-zinc-300 hover:shadow-md">

            {/* Image */}
            <div className="flex h-64 w-full items-center justify-center overflow-hidden bg-zinc-50 p-4">
                <img
                    src={product.images?.[0]}
                    alt={product.name || product.title}
                    className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                />
            </div>

            {/* Content */}
            <div className="flex flex-1 flex-col p-4">

                {/* Title */}
                <h3 className="line-clamp-2 min-h-12 text-base font-medium leading-6 text-gray-900">
                    <Link to={`/Description/${product.id}`} className="transition-colors hover:text-zinc-600 hover:underline">
                        {product.name || product.title}
                    </Link>
                </h3>

                {/* Description */}
                <p className="mt-2 line-clamp-2 text-sm leading-5 text-gray-500">
                    {product.description}
                </p>
                <p className={`mt-2 text-sm font-medium ${outOfStock ? "text-red-600" : "text-green-700"}`}>
                    {stock === null ? "Stock unavailable" : outOfStock ? "Out of stock" : `Stock: ${stock}`}
                </p>
                {/* Rating */}
                <div className="mt-3 flex items-center gap-1">
                    <span className="text-sm text-gray-700">4.5</span>

                    <div className="text-sm text-[#f08804]">
                        ★★★★★
                    </div>

                    <span className="text-xs text-gray-500">
                        (120)
                    </span>
                </div>

                {/* Price */}
                <div className="mt-3">
                    <span className="text-2xl font-semibold text-gray-900">
                        ${Number(product.price).toFixed(2)}
                    </span>
                </div>

  

                {/* Button */}
                <button
                    type="button"
                    onClick={onClick}
                    disabled={outOfStock}
                    className="mt-auto w-full rounded-xs bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 disabled:hover:bg-zinc-200"
                >
                    {outOfStock ? "Out of stock" : "Add to Cart"}
                </button>

            </div>
        </div>
    );
}
