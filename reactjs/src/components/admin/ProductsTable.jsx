import { RefreshCw, Package, Eye, Pencil, Trash2, Search } from "lucide-react";
import { formatPrice, getFirstImage } from "@/utils/Adminhelpers";
import { EmptyState, SkeletonRows, StockBadge, Thumb } from "@/components/Ui";

export default function ProductsTable({
    products,
    loading,
    error,
    page,
    totalPages,
    totalItems,
    searchTerm,
    onSearchChange,
    onPageChange,
    onRefresh,
    onDetails,
    onEdit,
    onDelete,
}) {
    return (
        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-950">Products</h2>
                    <p className="text-xs text-zinc-500">{totalItems} matching products</p>
                </div>
                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-60"
                >
                    <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="border-b border-zinc-100 px-5 py-3">
                <label className="flex items-center gap-2 rounded-md border border-zinc-200 px-3 transition focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-200">
                    <Search size={16} className="shrink-0 text-zinc-400" />
                    <input
                        type="search"
                        value={searchTerm}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Search all product fields..."
                        aria-label="Search products"
                        className="w-full py-2 text-sm text-zinc-800 outline-none"
                    />
                </label>
            </div>

            {error && (
                <p role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </p>
            )}

            {loading ? (
                <SkeletonRows rows={6} cols={5} />
            ) : products.length === 0 ? (
                <EmptyState
                    icon={Package}
                    text={searchTerm ? "No products match your search." : "No products yet. Add your first product using the form."}
                />
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                            <tr>
                                <th className="px-5 py-3 font-normal">Product</th>
                                <th className="px-4 py-3 font-normal">Category</th>
                                <th className="px-4 py-3 font-normal">Price</th>
                                <th className="px-4 py-3 font-normal">Stock</th>
                                <th className="px-4 py-3 text-right font-normal">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {products.map((product) => (
                                <tr key={product.id} className="transition hover:bg-zinc-50">
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-3">
                                            <Thumb src={getFirstImage(product.images)} alt={product.name} />
                                            <div className="min-w-0">
                                                <p className="truncate text-zinc-900">{product.name}</p>
                                                <p className="max-w-[220px] truncate text-xs text-zinc-500">
                                                    {product.description}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs text-zinc-600">
                                            {product.category}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-zinc-700">{formatPrice(product.price)}</td>
                                    <td className="px-4 py-3">
                                        <StockBadge stock={product.stock} />
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() => onDetails(product)}
                                                aria-label={`View details for ${product.name}`}
                                                className="rounded-md p-2 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
                                            >
                                                <Eye size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onEdit(product)}
                                                aria-label={`Edit ${product.name}`}
                                                className="rounded-md p-2 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
                                            >
                                                <Pencil size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(product)}
                                                aria-label={`Delete ${product.name}`}
                                                className="rounded-md p-2 text-zinc-500 transition hover:bg-red-50 hover:text-red-700"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 border-t border-zinc-100 px-5 py-4">
                    <button
                        type="button"
                        onClick={() => onPageChange(Math.max(0, page - 1))}
                        disabled={page === 0 || loading}
                        className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Previous
                    </button>
                    <span className="text-sm text-zinc-500">
                        Page {page + 1} of {totalPages}
                    </span>
                    <button
                        type="button"
                        onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
                        disabled={page >= totalPages - 1 || loading}
                        className="rounded-md border border-zinc-200 px-3 py-1.5 text-sm text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Next
                    </button>
                </div>
            )}
        </section>
    );
}