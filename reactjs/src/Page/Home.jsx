import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import Header from "../Component/Header";
import { jwtDecode } from "jwt-decode";
import Banner from "../section/Banner";
import Cart from "../Component/Cart";
import Footer from "../section/Footer";
import {
    filterProducts,
    getProductSearchDelay,
    shouldSearchProductsRemotely,
} from "../utils/productSearch";
import { hasUnavailableStock } from "../utils/cartInventory";

const PRODUCTS_PER_PAGE = 15;

async function fetchProductsPage(page, size = PRODUCTS_PER_PAGE, signal) {
    const response = await fetch(`/api/products/v1?page=${page}&size=${size}`, { signal });
    if (!response.ok) {
        throw new Error("Failed to fetch products");
    }
    const result = await response.json();
    if (!Array.isArray(result?.data?.content)) {
        throw new Error("The server returned an invalid products page");
    }
    return result.data;
}

export default function Home() {
    const navigate = useNavigate();
    const [client, setClient] = useState(null);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("");
    const catalogProducts = useRef([]);
    const catalogCategory = useRef("");
    const searchCache = useRef({ query: "", category: "", results: [] });
    const searchRequest = useRef(0);
    const [productPage, setProductPage] = useState(0);
    const [totalProductPages, setTotalProductPages] = useState(0);
    const [searchTerm, setSearchTerm] = useState("");
    const [orders, setOrders] = useState([]);
    const token = Cookies.get("token");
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
    const searchProducts = useCallback(async (query, page = 0, requestId, category = "") => {
        const normalizedQuery = query.trim();
        if (normalizedQuery) {
            const localMatches = filterProducts(catalogProducts.current, normalizedQuery, category);
            if (!shouldSearchProductsRemotely(normalizedQuery, localMatches)) {
                if (requestId === undefined || requestId === searchRequest.current) {
                    setProducts(localMatches.slice(page * PRODUCTS_PER_PAGE, (page + 1) * PRODUCTS_PER_PAGE));
                    setTotalProductPages(Math.ceil(localMatches.length / PRODUCTS_PER_PAGE));
                }
                return;
            }
            if (
                searchCache.current.query === normalizedQuery &&
                searchCache.current.category === category
            ) {
                const cachedResults = searchCache.current.results;
                if (requestId === undefined || requestId === searchRequest.current) {
                    setProducts(cachedResults.slice(page * PRODUCTS_PER_PAGE, (page + 1) * PRODUCTS_PER_PAGE));
                    setTotalProductPages(Math.ceil(cachedResults.length / PRODUCTS_PER_PAGE));
                }
                return;
            }
        }
        if (!normalizedQuery) {
            try {
                const response = await fetch(`/api/products/v1?page=${page}&size=${PRODUCTS_PER_PAGE}`);
                if (!response.ok) {
                    throw new Error("Failed to fetch products");
                }
                const result = await response.json();
                const pageData = result?.data;
                if (!Array.isArray(pageData?.content)) {
                    throw new Error("The server returned an invalid products page");
                }
                if (requestId !== undefined && requestId !== searchRequest.current) return;
                catalogProducts.current = pageData.content;
                catalogCategory.current = "";
                searchCache.current = { query: "", category: "", results: [] };
                setProducts(pageData.content);
                setTotalProductPages(pageData.totalPages ?? 0);
            } catch (error) {
                if (requestId === undefined || requestId === searchRequest.current) {
                    console.error(error);
                    setProducts([]);
                    setTotalProductPages(0);
                }
            }
            return;
        }
        try {
            const response = await fetch(
                `/api/products/v1/search/${encodeURIComponent(normalizedQuery)}`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                }
            );
            if (!response.ok) {
                throw new Error("Search failed");
            }
            const result = await response.json();
            const fetchedProducts = result?.data || result?.product || result?.products || result;
            if (!Array.isArray(fetchedProducts)) {
                throw new Error("The server returned an invalid products list");
            }
            const matchingProducts = category
                ? fetchedProducts.filter((product) =>
                    product.category?.toLocaleLowerCase() === category.toLocaleLowerCase()
                )
                : fetchedProducts;
            if (requestId !== undefined && requestId !== searchRequest.current) return;
            searchCache.current = { query: normalizedQuery, category, results: matchingProducts };
            setProducts(matchingProducts.slice(page * PRODUCTS_PER_PAGE, (page + 1) * PRODUCTS_PER_PAGE));
            setTotalProductPages(Math.ceil(matchingProducts.length / PRODUCTS_PER_PAGE));
        } catch (error) {
            if (requestId === undefined || requestId === searchRequest.current) {
                console.error(error);
                setProducts([]);
                setTotalProductPages(0);
            }
        }
    }, [token]);

    const loadCatalog = useCallback(async (query, page = 0, category = "", requestId) => {
        const normalizedQuery = query.trim();
        if (!normalizedQuery && !category) {
            try {
                const pageData = await fetchProductsPage(page);
                if (requestId !== undefined && requestId !== searchRequest.current) return;
                catalogProducts.current = pageData.content;
                catalogCategory.current = "";
                setProducts(pageData.content);
                setTotalProductPages(pageData.totalPages ?? 0);
            } catch (error) {
                console.error(error);
                setProducts([]);
                setTotalProductPages(0);
            }
            return;
        }
        if (!normalizedQuery && catalogCategory.current === category) {
            const categoryProducts = catalogProducts.current;
            if (requestId !== undefined && requestId !== searchRequest.current) return;
            setProducts(categoryProducts.slice(page * PRODUCTS_PER_PAGE, (page + 1) * PRODUCTS_PER_PAGE));
            setTotalProductPages(Math.ceil(categoryProducts.length / PRODUCTS_PER_PAGE));
            return;
        }

        try {
            const endpoint = category
                ? `/api/products/v1/Category/${encodeURIComponent(category)}`
                : `/api/products/v1/search/${encodeURIComponent(normalizedQuery)}`;
            const response = await fetch(endpoint);
            if (!response.ok) {
                throw new Error(category ? "Failed to fetch this category" : "Search failed");
            }
            const result = await response.json();
            const fetchedProducts = result?.data || result?.product || result?.products || result;
            if (!Array.isArray(fetchedProducts)) {
                throw new Error("The server returned an invalid products list");
            }
            if (requestId !== undefined && requestId !== searchRequest.current) return;
            catalogProducts.current = fetchedProducts;
            catalogCategory.current = category;
            searchCache.current = { query: "", category, results: [] };
            const filteredProducts = normalizedQuery && category
                ? fetchedProducts.filter((product) =>
                    [product.name, product.description, product.category]
                        .some((value) => value?.toLowerCase().includes(normalizedQuery.toLowerCase()))
                )
                : fetchedProducts;
            setProducts(filteredProducts.slice(page * PRODUCTS_PER_PAGE, (page + 1) * PRODUCTS_PER_PAGE));
            setTotalProductPages(Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE));
        } catch (error) {
            console.error(error);
            setProducts([]);
            setTotalProductPages(0);
        }
    }, []);

    useEffect(() => {
        const normalizedQuery = searchTerm.trim();
        const requestId = ++searchRequest.current;
        const debounceTimer = setTimeout(() => {
            if (selectedCategory && !normalizedQuery) {
                loadCatalog("", productPage, selectedCategory, requestId);
            } else {
                searchProducts(normalizedQuery, productPage, requestId, selectedCategory);
            }
        }, getProductSearchDelay(normalizedQuery));
        return () => clearTimeout(debounceTimer);
    }, [searchTerm, productPage, selectedCategory, searchProducts, loadCatalog]);

    useEffect(() => {
        let active = true;
        const loadCategories = async () => {
            try {
                const firstPage = await fetchProductsPage(0, 100);
                const allProducts = [...firstPage.content];
                for (let page = 1; page < (firstPage.totalPages ?? 0); page += 1) {
                    const pageData = await fetchProductsPage(page, 100);
                    allProducts.push(...pageData.content);
                }
                const categoryNames = [...new Set(
                    allProducts.map((product) => product.category?.trim()).filter(Boolean)
                )].sort((a, b) => a.localeCompare(b));
                if (active) {
                    setCategories(categoryNames);
                }
            } catch (error) {
                console.error("Failed to load product categories:", error);
            }
        };
        loadCategories();
        return () => {
            active = false;
        };
    }, []);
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
                throw new Error("Failed to add product to cart");
            }
            await getCartItems(cartOwnerId);
        } catch (error) {
            console.error(error);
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
            getUser();
        } catch (error) {
            console.error("Invalid token:", error);
            Cookies.remove("token");
            navigate("/");
        }
    }, [getCartItems, navigate, token]);
    return (
        <>
            <Header
                token={token}
                client={client}
                orderCount={orders.length}
                searchTerm={searchTerm}
                onSearchTermChange={(value) => {
                    setSearchTerm(value);
                    setProductPage(0);
                }}
                onSearch={(query) => {
                    setSearchTerm(query);
                    setProductPage(0);
                }}
            />
            <div className="pt-30 sm:pt-17">
                <Banner />
            </div>
            <section className="px-10 py-8 sm:px-6 lg:px-8">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-black">Our Products</h1>
                    <p className="mt-2 text-sm text-gray-600">Browse our products, organized by category.</p>
                </div>
                <h2 className="mb-3 text-lg font-semibold text-gray-900">Shop by category</h2>
                <div className="mb-6 flex flex-wrap gap-2" aria-label="Filter products by category">
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedCategory("");
                            setProductPage(0);
                        }}
                        aria-pressed={!selectedCategory}
                        className={`rounded-full border px-4 py-2 text-sm transition ${
                            !selectedCategory
                                ? "border-[#131921] bg-[#131921] text-white"
                                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                        }`}
                    >
                        All categories
                    </button>
                    {categories.map((category) => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => {
                                setSelectedCategory(category);
                                setProductPage(0);
                            }}
                            aria-pressed={selectedCategory === category}
                            className={`rounded-full border px-4 py-2 text-sm transition ${
                                selectedCategory === category
                                    ? "border-[#131921] bg-[#131921] text-white"
                                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
                {selectedCategory && (
                    <h2 className="mb-4 text-xl font-semibold text-gray-900">{selectedCategory}</h2>
                )}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 mx-0 sm:mx-6">
                    {Array.isArray(products) && products.map((product) => (
                        <Cart key={product.id} product={product} onClick={() => handleAddOrder(product)} />
                    ))}
                </div>
                {products.length === 0 && (
                    <p className="py-12 text-center text-gray-500">No products found.</p>
                )}
                {totalProductPages > 1 && (
                    <div className="mt-8 flex items-center justify-center gap-4">
                        <button
                            type="button"
                            onClick={() => setProductPage((page) => Math.max(0, page - 1))}
                            disabled={productPage === 0}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <span className="text-sm text-gray-600">
                            Page {productPage + 1} of {totalProductPages}
                        </span>
                        <button
                            type="button"
                            onClick={() => setProductPage((page) => Math.min(totalProductPages - 1, page + 1))}
                            disabled={productPage >= totalProductPages - 1}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                )}
            </section>
            <Footer />
        </>
    );
}