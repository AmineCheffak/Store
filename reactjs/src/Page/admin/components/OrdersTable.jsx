import { useState } from "react";
import { RefreshCw, ShoppingBag, Eye, Trash2, Search } from "lucide-react";
import { formatDate, formatPrice, getClientName, getFirstImage, getOrderItems, matchesSearch } from "../../../utils/Adminhelpers";
import { EmptyState, SkeletonRows, Thumb } from "../../../Component/Ui";
import OrderStatusSelect from "./OrderStatusSelect";

// Tswira sghira (l7a9a bzzaf) dyal awel produits f l commande
function ItemsPreview({ order, productMap }) {
    const items = getOrderItems(order);
    if (items.length === 0) {
        return <span className="text-xs text-gray-400">—</span>;
    }

    const visible = items.slice(0, 3);
    const rest = items.length - visible.length;

    return (
        <div className="flex items-center">
            <div className="flex -space-x-2">
                {visible.map((item) => (
                    <div key={item.key} className="rounded-lg ring-2 ring-white">
                        <Thumb
                            src={item.image ?? getFirstImage(productMap[item.productId]?.images)}
                            alt={item.name ?? productMap[item.productId]?.name ?? "Product"}
                            size="h-9 w-9"
                        />
                    </div>
                ))}
            </div>
            {rest > 0 && <span className="ml-2 text-xs text-gray-500">+{rest}</span>}
        </div>
    );
}

export default function OrdersTable({
    orders,
    products = [],
    loading,
    error,
    onRefresh,
    onDetails,
    onDelete,
    onStatusChange,
    updatingOrderId,
}) {
    const productMap = Object.fromEntries(products.map((product) => [product.id, product]));
    const [searchTerm, setSearchTerm] = useState("");
    const [statusError, setStatusError] = useState("");
    const filteredOrders = orders.filter((order) => {
        if (matchesSearch({
            ...order,
            clientName: getClientName(order.client),
            formattedDate: formatDate(order.createdAt),
        }, searchTerm)) {
            return true;
        }
        return getOrderItems(order).some((item) =>
            matchesSearch({ ...item, ...productMap[item.productId] }, searchTerm)
        );
    });

    const updateStatus = async (order, status) => {
        setStatusError("");
        try {
            await onStatusChange(order, status);
        } catch (updateError) {
            setStatusError(updateError.message || "Could not update order status.");
        }
    };

    return (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <div>
                    <h2 className="text-lg text-[#131921]">Orders</h2>
                    <p className="text-xs text-gray-500">{filteredOrders.length} matching orders</p>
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
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search all order fields..."
                        aria-label="Search orders"
                        className="w-full py-2 text-sm text-gray-800 outline-none"
                    />
                </label>
            </div>

            {error && (
                <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </p>
            )}
            {statusError && (
                <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {statusError}
                </p>
            )}

            {loading ? (
                <SkeletonRows rows={6} cols={4} />
            ) : filteredOrders.length === 0 ? (
                <EmptyState icon={ShoppingBag} text={searchTerm ? "No orders match your search." : "No orders yet."} />
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                                <th className="px-5 py-3 font-normal">Order</th>
                                <th className="px-5 py-3 font-normal">Client</th>
                                <th className="px-5 py-3 font-normal">Products</th>
                                <th className="px-5 py-3 font-normal">Total</th>
                                <th className="px-5 py-3 font-normal">Date</th>
                                <th className="px-5 py-3 font-normal">Status</th>
                                <th className="px-5 py-3 text-right font-normal">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredOrders.map((order) => (
                                <tr key={order.id} className="transition hover:bg-gray-50">
                                    <td className="px-5 py-3 font-mono text-xs text-gray-500" title={order.id}>
                                        #{String(order.id).slice(0, 8)}
                                    </td>
                                    <td className="px-5 py-3 text-gray-700">{getClientName(order.client)}</td>
                                    <td className="px-5 py-3">
                                        <ItemsPreview order={order} productMap={productMap} />
                                    </td>
                                    <td className="px-5 py-3 text-gray-900">{formatPrice(order.totalPrice)}</td>
                                    <td className="px-5 py-3 text-gray-500">{formatDate(order.createdAt)}</td>
                                    <td className="px-5 py-3">
                                        <OrderStatusSelect
                                            status={order.status || "PENDING"}
                                            disabled={updatingOrderId === order.id}
                                            onChange={(status) => updateStatus(order, status)}
                                        />
                                    </td>
                                    <td className="px-5 py-3 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onDetails(order)}
                                                aria-label={`View order ${order.id}`}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-700 transition hover:border-[#febd69] hover:bg-[#febd69]/10 hover:text-[#131921]"
                                            >
                                                <Eye size={14} />
                                                Details
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(order)}
                                                aria-label={`Delete order ${order.id}`}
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
        </section>
    );
}