import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import Header from "@/components/Header";
import Footer from "../section/Footer";
import { getProductStock, hasUnavailableStock } from "../utils/cartInventory";
import useAuth from "@/hooks/useAuth";

function getCartProductId(row) {
    if (row?.product && typeof row.product === "object") {
        return row.product.id || row.productId || row.id;
    }

    return row?.productId || row?.product || row?.id;
}

function getProductImage(product) {
    const firstImage = Array.isArray(product?.images)
        ? product.images[0]
        : product?.images;

    if (typeof firstImage === "string") {
        return firstImage;
    }

    return firstImage?.url || firstImage?.src || product?.image || "";
}

function normalizeCartPayload(payload) {
    const source =
        payload?.data ||
        payload?.cart ||
        payload?.items ||
        payload?.products ||
        payload;

    if (Array.isArray(source)) {
        return source;
    }

    if (Array.isArray(source?.items)) {
        return source.items;
    }

    if (Array.isArray(source?.products)) {
        return source.products;
    }

    return [];
}

export default function Carts() {
    const navigate = useNavigate();
    const { token, logout } = useAuth();

    const [client, setClient] = useState(null);
    const [orders, setOrders] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [cartError, setCartError] = useState("");
    const [checkoutMessage, setCheckoutMessage] = useState("");

    // Product ID
    const getProductId = getCartProductId;

    // Cart Row ID is used for selection
    const isSelected = (row) =>
        selectedProducts.includes(row?.id);

    const fetchProductCatalog = useCallback(async () => {
        try {
            const response = await fetch("/api/products/v1", {
                headers: {
                    "Content-Type": "application/json",
                    ...(token
                        ? { Authorization: `Bearer ${token}` }
                        : {}),
                },
            });

            if (!response.ok) {
                throw new Error("Failed to fetch product catalog");
            }

            const productPayload = await response.json();

            const products =
                productPayload?.data?.content ||
                productPayload?.data ||
                productPayload?.product ||
                productPayload?.products ||
                productPayload;

            return Array.isArray(products) ? products : [];
        } catch (error) {
            console.error(error);
            return [];
        }
    }, [token]);

    const loadCart = useCallback(async (ownerId) => {
        try {
            const cartResponse = await fetch(
                `/api/carts/v1/${ownerId}`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!cartResponse.ok) {
                throw new Error("Failed to fetch cart");
            }

            const cartData = await cartResponse.json();
            const cartRows = normalizeCartPayload(cartData);

            const catalog = await fetchProductCatalog();

            const productMap = new Map(
                catalog.map((product) => [
                    String(product.id),
                    product,
                ])
            );

            const missingProductIds = [
                ...new Set(
                    cartRows
                        .filter(
                            (row) =>
                                !row.product ||
                                typeof row.product !== "object"
                        )
                        .map(getProductId)
                        .filter(
                            (productId) =>
                                productId &&
                                !productMap.has(String(productId))
                        )
                ),
            ];

            const productResults = await Promise.all(
                missingProductIds.map(async (productId) => {
                    const response = await fetch(
                        `/api/products/v1/${productId}`
                    );

                    if (!response.ok) {
                        throw new Error(
                            `Failed to fetch product ${productId}`
                        );
                    }

                    const payload = await response.json();

                    const product =
                        payload?.data ||
                        payload?.product ||
                        payload;

                    if (
                        !product ||
                        typeof product !== "object" ||
                        !product.id
                    ) {
                        throw new Error(
                            `Invalid product response for ${productId}`
                        );
                    }

                    return [String(productId), product];
                })
            );

            productResults.forEach(([productId, product]) => {
                productMap.set(productId, product);
            });

            const enrichedOrders = cartRows.map((row) => ({
                ...row,
                product:
                    row.product &&
                    typeof row.product === "object"
                        ? row.product
                        : productMap.get(
                              String(getProductId(row))
                          ) || null,
            }));

            setOrders(enrichedOrders);

            // Keep only selections that still exist in the cart
            setSelectedProducts((previous) =>
                previous.filter((cartRowId) =>
                    enrichedOrders.some(
                        (row) => row.id === cartRowId
                    )
                )
            );

            setCartError("");
        } catch (error) {
            console.error(error);
            setCartError(
                "Could not load your cart products. Please refresh the page."
            );
        }
    }, [fetchProductCatalog, token]);

    // Delete one cart item
    const handleDeleteOrder = async (cartRowId) => {
        const ownerId = localStorage.getItem("userId");

        if (!cartRowId || !ownerId || !token) {
            return;
        }

        setCartError("");
        setCheckoutMessage("");

        try {
            const response = await fetch(
                `/api/carts/v1/${cartRowId}`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error("Failed to delete cart item");
            }

            // Remove the Cart Row ID from selection
            setSelectedProducts((previous) =>
                previous.filter((id) => id !== cartRowId)
            );

            await loadCart(ownerId);
        } catch (error) {
            console.error(error);
            setCartError(
                "Could not remove this product from your cart."
            );
        }
    };

    // Select or deselect one cart row
    const toggleSelectProduct = (row) => {
        const cartRowId = row?.id;

        if (!cartRowId) {
            return;
        }

        setSelectedProducts((previous) =>
            previous.includes(cartRowId)
                ? previous.filter((id) => id !== cartRowId)
                : [...previous, cartRowId]
        );
    };

    // Select or deselect all cart rows
    const toggleSelectAll = () => {
        if (selectedProducts.length === orders.length) {
            setSelectedProducts([]);
        } else {
            setSelectedProducts(
                orders
                    .map((row) => row.id)
                    .filter(Boolean)
            );
        }
    };

    // Create order using selected products only
    const handleGetOrder = async () => {
        const ownerId = localStorage.getItem("userId");

        if (
            !token ||
            !ownerId ||
            selectedProducts.length === 0 ||
            placingOrder
        ) {
            return;
        }

        // Find selected cart rows using Cart Row IDs
        const selectedRows = orders.filter((row) =>
            selectedProducts.includes(row.id)
        );

        if (
            selectedRows.length !== selectedProducts.length ||
            selectedRows.some(
                (row) => !row.id || !getProductId(row)
            )
        ) {
            setCartError(
                "Some selected cart items are invalid. Refresh your cart and try again."
            );
            return;
        }

        setPlacingOrder(true);
        setCartError("");
        setCheckoutMessage("");

        try {
            // Verify stock only for selected products
            const currentProducts = await Promise.all(
                selectedRows.map(async (row) => {
                    const productId = getProductId(row);

                    const productResponse = await fetch(
                        `/api/products/v1/${productId}`
                    );

                    if (!productResponse.ok) {
                        throw new Error(
                            `Failed to verify stock for product ${productId}`
                        );
                    }

                    const payload = await productResponse.json();

                    const product =
                        payload?.data?.product ||
                        payload?.data ||
                        payload?.product ||
                        payload;

                    if (
                        !product ||
                        String(product.id) !== String(productId)
                    ) {
                        throw new Error(
                            `Invalid product response for ${productId}`
                        );
                    }

                    return product;
                })
            );

            const currentProductsById = new Map(
                currentProducts.map((product) => [
                    String(product.id),
                    product,
                ])
            );

            setOrders((previousOrders) =>
                previousOrders.map((row) => {
                    const currentProduct =
                        currentProductsById.get(
                            String(getProductId(row))
                        );

                    return currentProduct
                        ? { ...row, product: currentProduct }
                        : row;
                })
            );

            if (
                currentProducts.some(
                    (product) =>
                        getProductStock(product) === null
                )
            ) {
                setCartError(
                    "Could not verify current stock. Please refresh your cart and try again."
                );
                return;
            }

            if (currentProducts.some(hasUnavailableStock)) {
                setCartError(
                    "Some selected products are out of stock. Remove them from your selection to continue."
                );
                return;
            }

            // Create order using Product IDs, not Cart Row IDs
            const response = await fetch("/api/orders/v1", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    user: ownerId,
                    products: selectedRows.map((row) => ({
                        id: getProductId(row),
                    })),
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to place order");
            }

            // Delete ONLY selected Cart Row IDs
            const deletionResults = await Promise.allSettled(
                selectedRows.map(async (row) => {
                    const deleteResponse = await fetch(
                        `/api/carts/v1/${row.id}`,
                        {
                            method: "DELETE",
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`,
                            },
                        }
                    );

                    if (!deleteResponse.ok) {
                        throw new Error(
                            `Failed to remove cart item ${row.id}`
                        );
                    }

                    return row.id;
                })
            );

            const failedDeletions = deletionResults.filter(
                (result) => result.status === "rejected"
            );

            failedDeletions.forEach((result) => {
                console.error(result.reason);
            });

            // Keep failed items selected; successful ones disappear
            const failedCartRowIds = failedDeletions.map(
                (_, index) => selectedRows[
                    deletionResults.findIndex(
                        (result) => result.status === "rejected"
                    )
                ]?.id
            ).filter(Boolean);

            await loadCart(ownerId);

            setSelectedProducts(failedCartRowIds);

            setCheckoutMessage(
                "Your order was placed successfully."
            );

            if (failedDeletions.length > 0) {
                setCartError(
                    "Your order was placed, but some selected items could not be removed from the cart."
                );
            }
        } catch (error) {
            console.error(error);
            setCartError(
                "Could not place your order. Please try again."
            );
        } finally {
            setPlacingOrder(false);
        }
    };

    // Load user and cart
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
                throw new Error("User ID not found in token");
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

                    const fetchedClient =
                        data?.data || data?.user || data;

                    setClient(fetchedClient);

                    await loadCart(userId);
                } catch (error) {
                    console.error(error);
                    setOrders([]);
                }
            };

            void getUser();
        } catch (error) {
            console.error("Invalid token:", error);
            logout();
            navigate("/");
        }
    }, [loadCart, logout, navigate, token]);

    // Calculate total cart price
    const totalPrice = orders.reduce((sum, row) => {
        const cartProduct = row?.product || row;

        return (
            sum +
            Number(
                cartProduct?.price || row?.price || 0
            )
        );
    }, 0);

    // Calculate selected products price
    const selectedTotalPrice = orders
        .filter(isSelected)
        .reduce((sum, row) => {
            const cartProduct = row?.product || row;

            return (
                sum +
                Number(
                    cartProduct?.price || row?.price || 0
                )
            );
        }, 0);

    return (
        <>
            <Header
                token={token}
                client={client}
                orderCount={orders.length}
            />

            <section className="min-h-screen bg-zinc-50 px-4 py-28 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl">

                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
                                Shopping Cart
                            </h1>

                            <p className="mt-2 text-sm text-zinc-500">
                                {orders.length} product(s) in cart
                            </p>
                        </div>

                        <div className="rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-sm">
                            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                                Total Price
                            </p>

                            <p className="mt-1 text-2xl font-semibold text-zinc-950">
                                ${Number(totalPrice).toFixed(2)}
                            </p>
                        </div>
                    </div>

                    {cartError && (
                        <p
                            role="alert"
                            className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                        >
                            {cartError}
                        </p>
                    )}

                    {checkoutMessage && (
                        <p
                            role="status"
                            className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                        >
                            {checkoutMessage}
                        </p>
                    )}

                    {orders.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center">
                            <p className="text-lg font-medium text-zinc-700">
                                No products in the shopping cart
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="mb-4 flex items-center justify-between">
                                <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                                    <input
                                        type="checkbox"
                                        checked={
                                            orders.length > 0 &&
                                            selectedProducts.length === orders.length
                                        }
                                        onChange={toggleSelectAll}
                                        className="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
                                    />

                                    Select all
                                </label>

                                <p className="text-sm text-zinc-500">
                                    {selectedProducts.length} selected
                                </p>
                            </div>

                            <div className="grid gap-4">
                                {orders.map((row, index) => {
                                    const cartProduct =
                                        row?.product || row;

                                    const selected = isSelected(row);

                                    return (
                                        <article
                                            key={row.id || `${getProductId(row)}-${index}`}
                                            className={`flex items-center justify-between rounded-xl border bg-white p-4 shadow-sm transition ${
                                                selected
                                                    ? "border-zinc-500 ring-1 ring-zinc-300"
                                                    : "border-zinc-200"
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() =>
                                                        toggleSelectProduct(row)
                                                    }
                                                    className="h-5 w-5 shrink-0 rounded border-zinc-300 accent-zinc-950"
                                                />

                                                <img
                                                    src={getProductImage(cartProduct)}
                                                    alt={
                                                        cartProduct?.name ||
                                                        cartProduct?.title ||
                                                        "Cart item"
                                                    }
                                                    className="h-20 w-20 rounded-lg border border-zinc-200 object-contain bg-zinc-50 p-2"
                                                />

                                                <div>
                                                    <h3 className="text-base font-medium text-zinc-950">
                                                        {cartProduct?.title ||
                                                            cartProduct?.name ||
                                                            "Product"}
                                                    </h3>

                                                    <p className="mt-1 text-sm text-zinc-500">
                                                        {cartProduct?.description || ""}
                                                    </p>

                                                    <p
                                                        className={`mt-1 text-sm font-medium ${
                                                            hasUnavailableStock(cartProduct)
                                                                ? "text-red-600"
                                                                : "text-green-700"
                                                        }`}
                                                    >
                                                        {getProductStock(cartProduct) === null
                                                            ? "Stock unavailable"
                                                            : getProductStock(cartProduct) <= 0
                                                                ? "Out of stock"
                                                                : `Stock: ${getProductStock(cartProduct)}`}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-sm text-zinc-500">
                                                    Price
                                                </p>

                                                <p className="text-lg font-semibold text-zinc-950">
                                                    ${Number(
                                                        cartProduct?.price ||
                                                        row?.price ||
                                                        0
                                                    ).toFixed(2)}
                                                </p>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDeleteOrder(row.id)
                                                    }
                                                    className="mt-3 rounded-md border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            {/* Checkout bar */}
                            <div className="sticky bottom-4 mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                                        Selected total
                                    </p>

                                    <p className="text-xl font-semibold text-zinc-950">
                                        ${Number(selectedTotalPrice).toFixed(2)}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleGetOrder}
                                    disabled={
                                        selectedProducts.length === 0 ||
                                        placingOrder ||
                                        orders.some(
                                            (row) =>
                                                selectedProducts.includes(row.id) &&
                                                hasUnavailableStock(
                                                    row?.product || row
                                                )
                                        )
                                    }
                                    className="rounded-md bg-zinc-950 px-6 py-3 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
                                >
                                    {placingOrder
                                        ? "Placing order..."
                                        : `Get Order (${selectedProducts.length})`}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </section>

            <Footer />
        </>
    );
}