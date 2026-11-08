import { RefreshCw, Package, Eye, Pencil, Trash2, Search } from "lucide-react";
import { formatPrice, getFirstImage } from "../../../utils/Adminhelpers";
import { EmptyState, SkeletonRows, StockBadge, Thumb } from "../../../Component/Ui";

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
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <div>
                    <h2 className="text-lg text-[#131921]">Products</h2>
                    <p className="text-xs text-gray-500">{totalItems} matching products</p>
                </div>
                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-[#febd69] px-3.5 py-2 text-sm text-[#131921] transition hover:bg-[#f3a847] disabled:opacity-60"
                >
                    <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            <div className="border-b border-gray-100 px-5 py-3">
                <label className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 focus-within:border-[#febd69]">
                    <Search size={16} className="shrink-0 text-gray-400" />
                    <input
                        type="search"
                        value={searchTerm}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Search all product fields..."
                        aria-label="Search products"
                        className="w-full py-2 text-sm text-gray-800 outline-none"
                    />
                </label>
            </div>

            {error && (
                <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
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
                        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                                <th className="px-5 py-3 font-normal">Product</th>
                                <th className="px-4 py-3 font-normal">Category</th>
                                <th className="px-4 py-3 font-normal">Price</th>
                                <th className="px-4 py-3 font-normal">Stock</th>
                                <th className="px-4 py-3 text-right font-normal">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {products.map((product) => (
                                <tr key={product.id} className="transition hover:bg-gray-50">
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-3">
                                            <Thumb src={getFirstImage(product.images)} alt={product.name} />
                                            <div className="min-w-0">
                                                <p className="truncate text-gray-900">{product.name}</p>
                                                <p className="max-w-[220px] truncate text-xs text-gray-500">
                                                    {product.description}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600">
                                            {product.category}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-gray-700">{formatPrice(product.price)}</td>
                                    <td className="px-4 py-3">
                                        <StockBadge stock={product.stock} />
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                type="button"
                                                onClick={() => onDetails(product)}
                                                aria-label={`View details for ${product.name}`}
                                                className="rounded-lg p-2 text-gray-700 transition hover:bg-gray-100"
                                            >
                                                <Eye size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onEdit(product)}
                                                aria-label={`Edit ${product.name}`}
                                                className="rounded-lg p-2 text-blue-700 transition hover:bg-blue-50"
                                            >
                                                <Pencil size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(product)}
                                                aria-label={`Delete ${product.name}`}
                                                className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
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
                <div className="flex items-center justify-center gap-4 border-t border-gray-100 px-5 py-4">
                    <button
                        type="button"
                        onClick={() => onPageChange(Math.max(0, page - 1))}
                        disabled={page === 0 || loading}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Previous
                    </button>
                    <span className="text-sm text-gray-600">
                        Page {page + 1} of {totalPages}
                    </span>
                    <button
                        type="button"
                        onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
                        disabled={page >= totalPages - 1 || loading}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Next
                    </button>
                </div>
            )}
        </section>
    );
}