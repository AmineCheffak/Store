import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import Header from "@/components/Header";
import Footer from "../section/Footer";
import { normalizeOrderHistory } from "../utils/orderHistory";
import useAuth from "@/hooks/useAuth";

function normalizeCartPayload(payload) {
    const source =
        payload?.data ||
        payload?.cart ||
        payload?.items ||
        payload?.products ||
        payload;

    if (Array.isArray(source)) return source;
    if (Array.isArray(source?.items)) return source.items;
    if (Array.isArray(source?.products)) return source.products;

    return [];
}

export default function HistoryOrder() {
    const navigate = useNavigate();
    const { token, logout } = useAuth();

    const [client, setClient] = useState(null);
    const [orders, setOrders] = useState([]);
    const [cartCount, setCartCount] = useState(0);
    const [productMap, setProductMap] = useState({});
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [ordersError, setOrdersError] = useState("");
    const [cancellingOrderId, setCancellingOrderId] = useState(null);
    const [cancelMessage, setCancelMessage] = useState("");

    const fetchProductCatalog = useCallback(async () => {
        try {
            const response = await fetch("/api/products/v1", {
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });

            if (!response.ok) {
                throw new Error("Failed to fetch product catalog");
            }

            const result = await response.json();

            const products =
                result?.data?.content ||
                result?.data ||
                result?.product ||
                result?.products ||
                result;

            const map = {};

            if (Array.isArray(products)) {
                products.forEach((product) => {
                    map[product.id] = product;
                });
            }

            setProductMap(map);
        } catch (error) {
            console.error(error);
            setProductMap({});
        }
    }, [token]);

    const fetchOrderHistory = useCallback(async (userId) => {
        setOrdersLoading(true);
        setOrdersError("");

        try {
            const response = await fetch(
                `/api/orders/v1/${userId}/All`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch order history");
            }

            const result = await response.json();
            const fetchedOrders = normalizeOrderHistory(result);

            if (!fetchedOrders) {
                throw new Error("Invalid order history");
            }

            setOrders(fetchedOrders);
        } catch (error) {
            console.error(error);
            setOrders([]);
            setOrdersError(
                "Could not load your order history. Please refresh the page."
            );
        } finally {
            setOrdersLoading(false);
        }
    }, [token]);

    const fetchCartCount = useCallback(async (userId) => {
        try {
            const response = await fetch(
                `/api/carts/v1/${userId}`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to fetch cart");
            }

            const result = await response.json();
            setCartCount(normalizeCartPayload(result).length);
        } catch (error) {
            console.error(error);
            setCartCount(0);
        }
    }, [token]);

    // Cancel order
    const handleCancelOrder = async (order) => {
        if (!order?.id || cancellingOrderId) return;

        const status = String(order.status || "").toUpperCase();

        // Only pending or confirmed orders can be cancelled
        if (!["PENDING", "CONFIRMED"].includes(status)) {
            setCancelMessage(
                "This order can no longer be cancelled."
            );
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to cancel order #${order.id}?`
        );

        if (!confirmed) return;

        setCancellingOrderId(order.id);
        setCancelMessage("");
        setOrdersError("");

        try {
            const response = await fetch(
                `/api/orders/v1/${order.id}/cancel`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!response.ok) {
                const details = await response.text();

                throw new Error(
                    details || "Failed to cancel order"
                );
            }

            // Update status locally
            setOrders((previousOrders) =>
                previousOrders.map((item) =>
                    item.id === order.id
                        ? { ...item, status: "CANCELLED" }
                        : item
                )
            );

            setCancelMessage(
                `Order #${order.id} has been cancelled successfully.`
            );
        } catch (error) {
            console.error(error);
            setOrdersError(
                "Could not cancel this order. Please try again."
            );
        } finally {
            setCancellingOrderId(null);
        }
    };

    useEffect(() => {
        if (!token) {
            navigate("/Login");
            return;
        }

        try {
            const decodedToken = jwtDecode(token);

            const userId =
                decodedToken.userId ||
                decodedToken.id ||
                decodedToken.sub;

            if (!userId) {
                throw new Error("User ID not found");
            }

            localStorage.setItem("userId", String(userId));

            const getUser = async () => {
                try {
                    const response = await fetch(
                        `/api/auth/v1/${userId}`,
                        {
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`,
                            },
                        }
                    );

                    if (!response.ok) {
                        throw new Error("Failed to fetch user");
                    }

                    const data = await response.json();

                    setClient(
                        data?.data || data?.user || data
                    );
                } catch (error) {
                    console.error(error);
                }
            };

            void (async () => {
                await getUser();

                await Promise.all([
                    fetchCartCount(userId),
                    fetchProductCatalog(),
                    fetchOrderHistory(userId),
                ]);
            })().catch((error) => {
                console.error(error);
            });
        } catch (error) {
            console.error("Invalid token:", error);
            logout();
            navigate("/");
        }
    }, [
        fetchCartCount,
        fetchOrderHistory,
        fetchProductCatalog,
        logout,
        navigate,
        token,
    ]);

    const statusStyles = {
        PENDING: "bg-amber-50 text-amber-700 border-amber-200",
        CONFIRMED: "bg-green-50 text-green-700 border-green-200",
        SHIPPED: "bg-blue-50 text-blue-700 border-blue-200",
        DELIVERED: "bg-green-50 text-green-700 border-green-200",
        CANCELLED: "bg-red-50 text-red-700 border-red-200",
        "UNDER PROCESSING": "bg-amber-50 text-amber-700 border-amber-200",
    };

    const canCancelOrder = (status) =>
        ["PENDING", "CONFIRMED"].includes(
            String(status || "").toUpperCase()
        );

    return (
        <>
            <Header
                token={token}
                client={client}
                orderCount={cartCount}
            />

            <section className="min-h-screen bg-zinc-50 px-4 py-28 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl">

                    <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
                        Order History
                    </h1>

                    <p className="mt-2 text-sm text-zinc-500">
                        {orders.length} order(s)
                    </p>

                    {ordersError && (
                        <p
                            role="alert"
                            className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                        >
                            {ordersError}
                        </p>
                    )}

                    {cancelMessage && (
                        <p
                            role="status"
                            className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                        >
                            {cancelMessage}
                        </p>
                    )}

                    {ordersLoading ? (
                        <p className="mt-8 rounded-xl border border-zinc-200 bg-white p-12 text-center text-zinc-500">
                            Loading your orders...
                        </p>
                    ) : orders.length === 0 ? (
                        <div className="mt-8 rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center">
                            <p className="text-lg font-medium text-zinc-700">
                                No orders yet
                            </p>
                        </div>
                    ) : (
                        <div className="mt-8 grid gap-6">
                            {orders.map((order, index) => {
                                const products = Array.isArray(order?.products)
                                    ? order.products
                                    : [];

                                const orderDate = order?.createdAt
                                    ? new Date(order.createdAt)
                                    : null;

                                const orderStatus =
                                    order?.status || "PENDING";

                                const normalizedStatus =
                                    String(orderStatus).toUpperCase();

                                const orderStatusStyle =
                                    statusStyles[normalizedStatus] ||
                                    "bg-gray-50 text-gray-700 border-gray-200";

                                return (
                                    <article
                                        key={order?.id || index}
                                        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
                                    >
                                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                                            <div>
                                                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                                                    Order #{String(order?.id || index + 1).slice(0, 8)}
                                                </p>

                                                {orderDate && (
                                                    <p className="mt-1 text-sm text-zinc-500">
                                                        {orderDate.toLocaleDateString()}{" "}
                                                        {orderDate.toLocaleTimeString([], {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </p>
                                                )}

                                                <span
                                                    className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${orderStatusStyle}`}
                                                >
                                                    {orderStatus}
                                                </span>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                                                    Total
                                                </p>

                                                <p className="text-xl font-semibold text-zinc-950">
                                                    ${Number(order?.totalPrice || 0).toFixed(2)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid gap-3">
                                            {products.map((item, productIndex) => {
                                                const productInfo = {
                                                    ...(productMap[item?.id] || {}),
                                                    ...item,
                                                };

                                                const productName =
                                                    productInfo?.name ||
                                                    productInfo?.title ||
                                                    `Product ${item?.id || ""}`;

                                                const imageValue =
                                                    Array.isArray(productInfo?.images)
                                                        ? productInfo.images[0]
                                                        : productInfo?.images ||
                                                          productInfo?.image;

                                                const productImage =
                                                    typeof imageValue === "string"
                                                        ? imageValue
                                                        : imageValue?.url ||
                                                          imageValue?.src ||
                                                          "";

                                                return (
                                                    <div
                                                        key={item?.id || productIndex}
                                                        className="flex items-center gap-4"
                                                    >
                                                        <img
                                                            src={productImage}
                                                            alt={productName}
                                                            className="h-16 w-16 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 object-contain p-2"
                                                        />

                                                        <div className="flex-1">
                                                            <p className="text-sm font-medium text-zinc-900">
                                                                {productName}
                                                            </p>

                                                            {productInfo?.price != null && (
                                                                <p className="text-xs text-zinc-500">
                                                                    ${Number(productInfo.price).toFixed(2)}
                                                                </p>
                                                            )}

                                                            {item?.quantity != null && (
                                                                <p className="text-xs text-zinc-500">
                                                                    Quantity: {item.quantity}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {canCancelOrder(orderStatus) && (
                                            <div className="mt-5 flex justify-end border-t border-zinc-100 pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCancelOrder(order)}
                                                    disabled={
                                                        cancellingOrderId === order.id
                                                    }
                                                    className="rounded-md bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {cancellingOrderId === order.id
                                                        ? "Cancelling..."
                                                        : "Cancel Order"}
                                                </button>
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            <Footer />
        </>
    );
}