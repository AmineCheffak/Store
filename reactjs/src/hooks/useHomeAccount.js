import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { hasUnavailableStock } from "@/utils/cartInventory";
import useAuth from "@/hooks/useAuth";

export default function useHomeAccount() {
    const navigate = useNavigate();
    const { token, logout } = useAuth();
    const [client, setClient] = useState(null);
    const [orders, setOrders] = useState([]);

    const getCartItems = useCallback(async (cartOwnerId) => {
        if (!cartOwnerId) {
            return [];
        }
        try {
            const response = await fetch(`/api/carts/v1/${cartOwnerId}`, {
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });
            if (!response.ok) {
                throw new Error("Failed to fetch cart");
            }
            const result = await response.json();
            const payload = result?.data || result?.cart || result?.items || result?.products || result;
            const cartItems = Array.isArray(payload)
                ? payload
                : Array.isArray(payload?.items)
                    ? payload.items
                    : Array.isArray(payload?.products)
                        ? payload.products
                        : [];
            setOrders(cartItems);
            return cartItems;
        } catch (error) {
            console.error(error);
            setOrders([]);
            return [];
        }
    }, [token]);

    const handleAddOrder = async (product) => {
        if (hasUnavailableStock(product)) {
            return;
        }
        if (!token) {
            navigate("/Login");
            return;
        }
        if (!product?.id) {
            return;
        }
        const cartOwnerId = client?.id || client?.uuid || client?.clientId || localStorage.getItem("userId");
        if (!cartOwnerId) {
            console.error("No client id available for cart request");
            return;
        }
        try {
            const response = await fetch("/api/carts/v1", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    client: cartOwnerId,
                    product: product.id,
                }),
            });
            if (!response.ok) {
                const errorDetails = await response.text();

                console.error("Cart API Error:", {
                    status: response.status,
                    statusText: response.statusText,
                    details: errorDetails,
                });

                throw new Error("Failed to add product to cart");
            }
            await getCartItems(cartOwnerId);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        if (!token) {
            return;
        }
        try {
            const decodedToken = jwtDecode(token);
            const userId = decodedToken.userId || decodedToken.id || decodedToken.sub;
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
                    const fetchedClient = data?.data || data?.user || data;
                    setClient(fetchedClient);
                    await getCartItems(userId);
                } catch (error) {
                    console.error(error);
                }
            };
            void getUser();
        } catch (error) {
            console.error("Invalid token:", error);
            logout();
            navigate("/");
        }
    }, [getCartItems, logout, navigate, token]);

    return { client, orders, token, handleAddOrder };
}
