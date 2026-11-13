import { useEffect, useMemo, useState } from "react";
import { X, PackageOpen, Phone, MapPin, Calendar, Wallet, Boxes, CircleCheck } from "lucide-react";
import api, { getApiErrorMessage } from "@/utils/api";
import {
    formatDate,
    formatPrice,
    getClientName,
    getFirstImage,
    getOrderItems,
} from "@/utils/Adminhelpers";
import { EmptyState, Spinner, Thumb } from "@/components/Ui";
import OrderStatusSelect from "./OrderStatusSelect";

function statusClasses(status) {
    const s = String(status ?? "").toLowerCase();
    if (/deliver|complete|done/.test(s)) {
        return "bg-green-50 text-green-700 ring-green-200";
    }
    if (/cancel|reject|fail/.test(s)) {
        return "bg-red-50 text-red-700 ring-red-200";
    }
    if (/ship|transit/.test(s)) {
        return "bg-blue-50 text-blue-700 ring-blue-200";
    }
    return "bg-amber-50 text-amber-700 ring-amber-200";
}

function StatusBadge({ status }) {
    if (!status) {
        return null;
    }
    return (
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs ring-1 ring-inset ${statusClasses(status)}`}>
            {status}
        </span>
    );
}

function ClientCard({ client }) {
    const [avatarFailed, setAvatarFailed] = useState(false);
    const isObject = client && typeof client === "object";
    const name = getClientName(client);
    const address = isObject ? client.addras ?? client.address : null;
    const phone = isObject ? client.phone : null;
    const avatar = isObject ? client.avatar : null;

    return (
        <div className="flex items-center gap-4">
            {avatar && !avatarFailed ? (
                <img
                    src={avatar}
                    alt={name}
                    onError={() => setAvatarFailed(true)}
                    className="h-12 w-12 shrink-0 rounded-full border border-zinc-200 object-cover"
                />
            ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
                    {String(name).charAt(0).toUpperCase() || "U"}
                </div>
            )}
            <div className="min-w-0">
                <p className="truncate text-zinc-900">{name}</p>
                <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-zinc-500">
                    {phone && (
                        <span className="inline-flex items-center gap-1">
                            <Phone size={12} />
                            {phone}
                        </span>
                    )}
                    {address && (
                        <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {address}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

function SummaryItem({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-zinc-500 ring-1 ring-zinc-200">
                <Icon size={16} />
            </div>
            <div>
                <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
                <p className="text-sm text-zinc-900">{value}</p>
            </div>
        </div>
    );
}

export default function OrderDetailsModal({
    order,
    catalogProducts = [],
    onClose,
    onStatusChanged,
    updatingOrderId,
}) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [productLookup, setProductLookup] = useState({ idsKey: "", products: {} });
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [confirmError, setConfirmError] = useState("");

    // 1) Jib l commande kamla mn l backend
    useEffect(() => {
        let active = true;

        api.get(`/orders/v1/${order.id}`)
            .then((response) => {
                if (active) {
                    setDetail(response.data?.data ?? null);
                }
            })
            .catch((err) => {
                if (active) {
                    setError(getApiErrorMessage(err));
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [order.id]);

    // Escape kaysedd l modal, w l page ma-katscrollich mn wra
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [onClose]);

    const current = detail ?? order;
    const orderStatus = current.status || "PENDING";
    const catalogById = useMemo(
        () => Object.fromEntries(catalogProducts.map((product) => [product.id, product])),
        [catalogProducts]
    );

    const changeOrderStatus = async (status) => {
        setUpdatingStatus(true);
        setConfirmError("");
        try {
            const updatedOrder = await onStatusChanged(order, status);
            if (!updatedOrder) {
                throw new Error("The server did not return the updated order.");
            }
            setDetail(updatedOrder);
        } catch (confirmRequestError) {
            setConfirmError(getApiErrorMessage(confirmRequestError));
        } finally {
            setUpdatingStatus(false);
        }
    };

    const baseItems = useMemo(() => {
        const fromDetail = getOrderItems(detail);
        return fromDetail.length > 0 ? fromDetail : getOrderItems(order);
    }, [detail, order]);

    // 2) Kol produit li kayn ghir b l id: GET /products/v1/{id}
    const idsKey = useMemo(() => {
        const ids = baseItems
            .filter((item) => {
                const product = catalogById[item.productId];
                return item.productId && (
                    (!item.name && !product?.name) ||
                    (!item.image && !getFirstImage(product?.images)) ||
                    (item.price == null && product?.price == null)
                );
            })
            .map((item) => item.productId);
        return [...new Set(ids)].join(",");
    }, [baseItems, catalogById]);
    const productsById = useMemo(
        () => productLookup.idsKey === idsKey ? productLookup.products : {},
        [productLookup, idsKey]
    );
    const productsLoading = Boolean(idsKey) && productLookup.idsKey !== idsKey;

    useEffect(() => {
        const ids = idsKey ? idsKey.split(",") : [];
        if (ids.length === 0) {
            return undefined;
        }

        let active = true;
        // 
        Promise.allSettled(
            ids.map((id) => api.get(`/products/v1/${id}`))
        )
            .then((results) => {
                if (!active) {
                    return;
                }

                const map = {};

                results.forEach((result, index) => {
                    if (result.status === "fulfilled") {
                        map[ids[index]] = result.value.data?.data ?? null;
                    }
                });

                setProductLookup({ idsKey, products: map });
            })
        .catch((error) => {
            if (active) {
                console.error("Failed to load product details:", error);
            }
        });
    }, [idsKey]);

    // 3) D-dmj data dyal l commande m3a data dyal l produits
    const items = useMemo(
        () =>
            baseItems.map((item) => {
                const product = productsById[item.productId] ?? catalogById[item.productId];
                return {
                    ...item,
                    name: item.name ?? product?.name ?? null,
                    category: item.category || product?.category || "",
                    image: item.image ?? getFirstImage(product?.images),
                    price: item.price ?? Number(product?.price ?? 0),
                };
            }),
        [baseItems, catalogById, productsById]
    );

    const itemsTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = Number(current?.totalPrice ?? itemsTotal);
    const unitsCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="order-details-title"
                onClick={(event) => event.stopPropagation()}
                className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl"
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-6 py-4">
                    <div>
                        <h2 id="order-details-title" className="text-lg font-semibold text-zinc-950">
                            Order details
                        </h2>
                        <p className="font-mono text-xs text-zinc-500" title={order.id}>
                            #{String(order.id).slice(0, 8)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-md p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-950"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {/* Client */}
                    <div className="border-b border-zinc-100 px-6 py-4">
                        <p className="mb-3 text-xs uppercase tracking-wide text-zinc-500">Customer</p>
                        <ClientCard client={current?.clientInfo ?? current?.client} />
                    </div>

                    {/* Summary */}
                    <div className="grid gap-4 border-b border-zinc-100 bg-zinc-50 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
                        <SummaryItem icon={Calendar} label="Date" value={formatDate(current?.createdAt)} />
                        <SummaryItem icon={Boxes} label="Items" value={`${unitsCount} (${items.length} products)`} />
                        <SummaryItem icon={Wallet} label="Total" value={formatPrice(total)} />
                        <SummaryItem icon={CircleCheck} label="Order status" value={orderStatus} />
                    </div>

                    {/* Items */}
                    {loading && items.length === 0 ? (
                        <div className="flex items-center justify-center gap-2 px-6 py-16 text-sm text-zinc-500">
                            <Spinner className="h-5 w-5" />
                            Loading order…
                        </div>
                    ) : items.length === 0 ? (
                        <>
                            {error && (
                                <p role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    {error}
                                </p>
                            )}
                            <EmptyState icon={PackageOpen} text="No products found in this order." />
                        </>
                    ) : (
                        <ul className="divide-y divide-zinc-100">
                            {items.map((item) => {
                                const waiting = productsLoading && (!item.name || !item.image);
                                return (
                                    <li key={item.key} className="flex items-center gap-4 px-6 py-4">
                                        {waiting && !item.image ? (
                                            <div className="h-16 w-16 shrink-0 animate-pulse rounded-lg bg-zinc-200" />
                                        ) : (
                                            <Thumb src={item.image} alt={item.name ?? "Product"} size="h-16 w-16" />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            {waiting && !item.name ? (
                                                <div className="h-4 w-40 animate-pulse rounded bg-zinc-200" />
                                            ) : (
                                                <p className="truncate text-sm text-zinc-900">
                                                    {item.name ?? "Unknown product"}
                                                </p>
                                            )}
                                            <div className="mt-1 flex flex-wrap items-center gap-2">
                                                {item.category && (
                                                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                                                        {item.category}
                                                    </span>
                                                )}
                                                <StatusBadge status={item.status} />
                                            </div>
                                            <p className="mt-1 text-xs text-zinc-500">
                                                {item.quantity} × {formatPrice(item.price)}
                                            </p>
                                        </div>
                                        <p className="text-sm text-zinc-900">
                                            {formatPrice(item.price * item.quantity)}
                                        </p>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-zinc-100 px-6 py-4">
                    <div>
                        <p className="text-sm text-zinc-500">
                            Total <span className="text-zinc-900">{formatPrice(total)}</span>
                        </p>
                        {confirmError && <p role="alert" className="mt-1 text-xs text-red-700">{confirmError}</p>}
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            disabled={loading || productsLoading || items.length === 0}
                            className="rounded-md border border-zinc-200 px-4 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Print invoice
                        </button>
                        {updatingStatus ? (
                            <span className="inline-flex items-center gap-2 text-sm text-zinc-500">
                                <Spinner />
                                Updating…
                            </span>
                        ) : (
                            <OrderStatusSelect
                                status={orderStatus}
                                disabled={loading || updatingOrderId === order.id}
                                onChange={changeOrderStatus}
                            />
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                        >
                            Close
                        </button>
                    </div>
                </div>
                <style>{`
                    @media print {
                        @page { margin: 16mm; }
                        body * { visibility: hidden !important; }
                        #order-invoice-print,
                        #order-invoice-print * { visibility: visible !important; }
                        #order-invoice-print {
                            display: block !important;
                            position: fixed;
                            inset: 0;
                            width: 100%;
                            padding: 24px;
                            background: white;
                            color: #111827;
                        }
                    }
                `}</style>
                <article id="order-invoice-print" className="hidden">
                    <header className="mb-8 flex items-start justify-between border-b border-gray-300 pb-5">
                        <div>
                            <h1 className="text-3xl font-bold text-[#131921]">Store invoice</h1>
                            <p className="mt-2 text-sm text-gray-600">Order #{String(current.id).slice(0, 8)}</p>
                        </div>
                        <div className="text-right text-sm text-gray-600">
                            <p>{formatDate(current.createdAt)}</p>
                            <p className="mt-1">Status: {orderStatus}</p>
                        </div>
                    </header>
                    <section className="mb-6">
                        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Bill to</h2>
                        <p className="mt-1 font-medium text-gray-900">
                            {getClientName(current.clientInfo ?? current.client)}
                        </p>
                    </section>
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-gray-300">
                                <th className="py-2 font-semibold">Product</th>
                                <th className="py-2 text-right font-semibold">Qty</th>
                                <th className="py-2 text-right font-semibold">Unit price</th>
                                <th className="py-2 text-right font-semibold">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.key} className="border-b border-gray-200">
                                    <td className="py-3">{item.name ?? "Product"}</td>
                                    <td className="py-3 text-right">{item.quantity}</td>
                                    <td className="py-3 text-right">{formatPrice(item.price)}</td>
                                    <td className="py-3 text-right">{formatPrice(item.price * item.quantity)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr>
                                <th colSpan="3" className="pt-4 text-right text-base">Grand total</th>
                                <th className="pt-4 text-right text-base">{formatPrice(total)}</th>
                            </tr>
                        </tfoot>
                    </table>
                </article>
            </div>
        </div>
    );
}