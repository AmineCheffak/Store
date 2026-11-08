import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import Header from "../Component/Header";
import Footer from "../section/Footer";
import { getProductStock, hasUnavailableStock } from "../utils/cartInventory";

function getCartProductId(row) {
    if (row?.product && typeof row.product === "object") {
        return row.product.id || row.productId || row.id;
    }
    return row?.productId || row?.product || row?.id;
}

function getProductImage(product) {
    const firstImage = Array.isArray(product?.images) ? product.images[0] : product?.images;
    if (typeof firstImage === "string") {
        return firstImage;
    }
    return firstImage?.url || firstImage?.src || product?.image || "";
}

function normalizeCartPayload(payload) {
    const source = payload?.data || payload?.cart || payload?.items || payload?.products || payload;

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
    const token = Cookies.get("token");
    const [client, setClient] = useState(null);
    const [orders, setOrders] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [placingOrder, setPlacingOrder] = useState(false);
    const [cartError, setCartError] = useState("");
    const [checkoutMessage, setCheckoutMessage] = useState("");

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

            const productPayload = await response.json();
            const products = productPayload?.data?.content
                || productPayload?.data
                || productPayload?.product
                || productPayload?.products
                || productPayload;
            return Array.isArray(products) ? products : [];
        } catch (error) {
            console.error(error);
            return [];
        }
    }, [token]);

    const loadCart = useCallback(async (ownerId) => {
        try {
            const cartResponse = await fetch(`/api/carts/v1/${ownerId}`, {
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!cartResponse.ok) {
                throw new Error("Failed to fetch cart");
            }

            const cartData = await cartResponse.json();
            const cartRows = normalizeCartPayload(cartData);

            const catalog = await fetchProductCatalog();
            const productMap = new Map(catalog.map((product) => [product.id, product]));
            const missingProductIds = [...new Set(cartRows
                .filter((row) => !row.product || typeof row.product !== "object")
                .map(getCartProductId)
                .filter((productId) => productId && !productMap.has(productId)))];
            const productResults = await Promise.all(missingProductIds.map(async (productId) => {
                const response = await fetch(`/api/products/v1/${productId}`);
                if (!response.ok) {
                    throw new Error(`Failed to fetch product ${productId}`);
                }
                const payload = await response.json();
                const product = payload?.data || payload?.product || payload;
                if (!product || typeof product !== "object" || !product.id) {
                    throw new Error(`The server returned an invalid product for ${productId}`);
                }
                return [productId, product];
            }));
            productResults.forEach(([productId, product]) => productMap.set(productId, product));

            const enrichedOrders = cartRows.map((row) => ({
                ...row,
                product: row.product && typeof row.product === "object"
                    ? row.product
                    : productMap.get(getCartProductId(row)) || null,
            }));

            setOrders(enrichedOrders);
            setCartError("");
        } catch (error) {
            console.error(error);
            setCartError("Could not load your cart products. Please refresh the page.");
        }
    }, [fetchProductCatalog, token]);

    const handleDeleteOrder = async (cartRowId) => {
        const ownerId = localStorage.getItem("userId");

        if (!cartRowId || !ownerId || !token) {
            return;
        }

        setCartError("");
        setCheckoutMessage("");
        try {
            const response = await fetch(`/api/carts/v1/${cartRowId}`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error("Failed to delete cart item");
            }

            const deletedRow = orders.find((row) => row.id === cartRowId);
            const deletedProductId = deletedRow ? getProductId(deletedRow) : null;
            setSelectedProducts((prev) => prev.filter((id) => id !== deletedProductId));
            await loadCart(ownerId);
        } catch (error) {
            console.error(error);
            setCartError("Could not remove this product from your cart.");
        }
    };

    const getProductId = getCartProductId;

    const isSelected = (row) => selectedProducts.includes(getProductId(row));

    const toggleSelectProduct = (row) => {
        const productId = getProductId(row);
        if (!productId) {
            return;
        }
        setSelectedProducts((prev) =>
            prev.includes(productId)
                ? prev.filter((id) => id !== productId)
                : [...prev, productId]
        );
    };

    const toggleSelectAll = () => {
        if (selectedProducts.length === orders.length) {
            setSelectedProducts([]);
        } else {
            setSelectedProducts(orders.map((row) => getProductId(row)).filter(Boolean));
        }
    };

    const handleGetOrder = async () => {
        const ownerId = localStorage.getItem("userId");

        if (!token || !ownerId || selectedProducts.length === 0) {
            return;
        }

        const selectedRows = orders.filter((row) => selectedProducts.includes(getProductId(row)));
        const selectedRowIds = selectedRows.map((row) => row.id).filter(Boolean);
        if (selectedRows.length !== selectedProducts.length || selectedRowIds.length !== selectedRows.length) {
            setCartError("Some selected cart items are invalid. Refresh your cart and try again.");
            return;
        }

        setPlacingOrder(true);
        setCartError("");
        setCheckoutMessage("");
        try {
            let currentProducts;
            try {
                currentProducts = await Promise.all(selectedRows.map(async (row) => {
                    const productId = getProductId(row);
                    const productResponse = await fetch(`/api/products/v1/${productId}`);
                    if (!productResponse.ok) {
                        throw new Error(`Failed to verify stock for product ${productId}`);
                    }

                    const payload = await productResponse.json();
                    const product = payload?.data?.product
                        || payload?.data
                        || payload?.product
                        || payload;
                    if (!product || product.id !== productId) {
                        throw new Error(`Invalid product response for ${productId}`);
                    }
                    return product;
                }));
            } catch (error) {
                console.error(error);
                setCartError("Could not verify current stock. Please refresh your cart and try again.");
                return;
            }

            const currentProductsById = new Map(currentProducts.map((product) => [product.id, product]));
            setOrders((previousOrders) => previousOrders.map((row) => {
                const currentProduct = currentProductsById.get(getProductId(row));
                return currentProduct ? { ...row, product: currentProduct } : row;
            }));

            if (currentProducts.some((product) => getProductStock(product) === null)) {
                setCartError("Could not verify current stock. Please refresh your cart and try again.");
                return;
            }
            if (currentProducts.some(hasUnavailableStock)) {
                setCartError("Some selected products are out of stock. Remove them from your selection to continue.");
                return;
            }

            const response = await fetch("/api/orders/v1", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    user: ownerId,
                    products: selectedProducts.map((id) => ({ id })),
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to place order");
            }

            setSelectedProducts([]);
            const cartRowIds = orders.map((row) => row.id).filter(Boolean);
            const rowsWithoutIds = orders.length - cartRowIds.length;
            const deletionResults = await Promise.allSettled(cartRowIds.map(async (cartRowId) => {
                const deleteResponse = await fetch(`/api/carts/v1/${cartRowId}`, {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer ".concat(token),
                    },
                });
                if (!deleteResponse.ok) {
                    throw new Error(`Failed to remove cart item ${cartRowId}`);
                }
            }));
            const failedDeletions = deletionResults.filter((result) => result.status === "rejected");
            failedDeletions.forEach((result) => console.error(result.reason));
            setCheckoutMessage("Your order was placed successfully.");
            await loadCart(ownerId);
            if (failedDeletions.length > 0 || rowsWithoutIds > 0) {
                setCartError("Your order was placed, but some items could not be removed from the cart.");
            }
        } catch (error) {
            console.error(error);
            setCartError("Could not place your order. Please try again.");
        } finally {
            setPlacingOrder(false);
        }
    };

    useEffect(() => {
        if (!token) {
            navigate("/Login");
            return;
        }

        try {
            const decodedToken = jwtDecode(token);
            const userId = decodedToken.userId || decodedToken.id || decodedToken.sub;
            localStorage.setItem("userId", String(userId));

            const getUser = async () => {
                try {
                    const response = await fetch(`/api/auth/v1/${userId}`, {
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                        },
                    });

                    if (!response.ok) {
                        throw new Error("Failed to fetch user");
                    }

                    const data = await response.json();
                    const fetchedClient = data?.data || data?.user || data;
                    setClient(fetchedClient);

                    await loadCart(userId);
                } catch (error) {
                    console.error(error);
                    setOrders([]);
                }
            };

            getUser();
        } catch (error) {
            console.error("Invalid token:", error);
            Cookies.remove("token");
            navigate("/");
        }
    }, [loadCart, navigate, token]);

    const totalPrice = orders.reduce((sum, product) => {
        const cartProduct = product?.product || product;
        return sum + Number(cartProduct?.price || product?.price || 0);
    }, 0);

    const selectedTotalPrice = orders
        .filter((row) => isSelected(row))
        .reduce((sum, product) => {
            const cartProduct = product?.product || product;
            return sum + Number(cartProduct?.price || product?.price || 0);
        }, 0);

    return (
        <>
            <Header token={token} client={client} orderCount={orders.length} />
            <section className="min-h-screen px-4 py-28 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl">
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-black">Shopping Cart</h1>
                            <p className="mt-2 text-sm text-gray-600">
                                {orders.length} product(s) selected
                            </p>
                        </div>
                        <div className="rounded-2xl bg-white px-5 py-4 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                Total Price
                            </p>
                            <p className="mt-1 text-2xl font-bold text-[#131921]">
                                ${Number(totalPrice).toFixed(2)}
                            </p>
                        </div>
                    </div>

                    {cartError && (
                        <p role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {cartError}
                        </p>
                    )}
                    {checkoutMessage && (
                        <p role="status" className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                            {checkoutMessage}
                        </p>
                    )}

                    {orders.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
                            <p className="text-lg font-medium text-gray-700">No products in the shopping cart</p>
                        </div>
                    ) : (
                        <>
                            <div className="mb-4 flex items-center justify-between">
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                    <input
                                        type="checkbox"
                                        checked={orders.length > 0 && selectedProducts.length === orders.length}
                                        onChange={toggleSelectAll}
                                        className="h-4 w-4 rounded border-gray-300 accent-[#febd69]"
                                    />
                                    Select all
                                </label>
                                <p className="text-sm text-gray-500">
                                    {selectedProducts.length} selected
                                </p>
                            </div>

                            <div className="grid gap-4">
                                {orders.map((product, index) => {
                                    const cartProduct = product?.product || product;
                                    const selected = isSelected(product);

                                    return (
                                        <article
                                            key={`${cartProduct?.id || product?.id || index}-${index}`}
                                            className={`flex items-center justify-between rounded-2xl border bg-white p-4 shadow-sm transition ${
                                                selected ? "border-[#febd69] ring-1 ring-[#febd69]" : "border-gray-200"
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() => toggleSelectProduct(product)}
                                                    className="h-5 w-5 shrink-0 rounded border-gray-300 accent-[#febd69]"
                                                />
                                                <img
                                                    src={getProductImage(cartProduct)}
                                                    alt={cartProduct?.name || cartProduct?.title || "Cart item"}
                                                    className="h-20 w-20 rounded-lg border border-gray-200 object-contain bg-white p-2"
                                                />
                                                <div>
                                                    <h3 className="text-base font-semibold text-gray-900">
                                                        {cartProduct?.title || cartProduct?.name || "Product"}
                                                    </h3>
                                                    <p className="mt-1 text-sm text-gray-500">
                                                        {cartProduct?.description || ""}
                                                    </p>
                                                    <p className={`mt-1 text-sm font-medium ${
                                                        hasUnavailableStock(cartProduct) ? "text-red-600" : "text-green-700"
                                                    }`}>
                                                        {getProductStock(cartProduct) === null
                                                            ? "Stock unavailable"
                                                            : getProductStock(cartProduct) <= 0
                                                                ? "Out of stock"
                                                                : `Stock: ${getProductStock(cartProduct)}`}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm text-gray-500">Price</p>
                                                <p className="text-lg font-bold text-gray-900">
                                                    ${Number(cartProduct?.price || product?.price || 0).toFixed(2)}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteOrder(product?.id)}
                                                    className="mt-3 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            {/* Sticky bottom bar to place the order */}
                            <div className="sticky bottom-4 mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Selected total
                                    </p>
                                    <p className="text-xl font-bold text-[#131921]">
                                        ${Number(selectedTotalPrice).toFixed(2)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleGetOrder}
                                    disabled={selectedProducts.length === 0
                                        || placingOrder
                                        || orders.some((row) =>
                                            selectedProducts.includes(getProductId(row)) && hasUnavailableStock(row)
                                        )}
                                    className="rounded-full bg-[#febd69] px-6 py-3 text-sm font-bold text-gray-900 transition hover:bg-[#f3a847] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {placingOrder ? "Placing order..." : `Get Order (${selectedProducts.length})`}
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