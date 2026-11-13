import { useCallback, useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import useApiCache from "@/hooks/useApiCache";
import {
    filterProducts,
    getProductSearchDelay,
    shouldSearchProductsRemotely,
} from "@/utils/productSearch";

const PRODUCTS_PER_PAGE = 15;

async function fetchProductsPage(getCached, page, size = PRODUCTS_PER_PAGE) {
    return getCached(`products:page:${page}:${size}`, async () => {
        const response = await fetch(`/api/products/v1?page=${page}&size=${size}`);
        if (!response.ok) {
            throw new Error("Failed to fetch products");
        }
        const result = await response.json();
        if (!Array.isArray(result?.data?.content)) {
            throw new Error("The server returned an invalid products page");
        }
        return result.data;
    });
}

async function fetchProductList(getCached, key, endpoint, options) {
    return getCached(key, async () => {
        const response = await fetch(endpoint, options);
        if (!response.ok) {
            throw new Error("Failed to fetch products");
        }
        const result = await response.json();
        const products = result?.data || result?.product || result?.products || result;
        if (!Array.isArray(products)) {
            throw new Error("The server returned an invalid products list");
        }
        return products;
    });
}

export default function useHomeCatalog() {
    const { getCached } = useApiCache();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("");
    const catalogProducts = useRef([]);
    const catalogCategory = useRef("");
    const searchCache = useRef({ query: "", category: "", results: [] });
    const searchRequest = useRef(0);
    const [productPage, setProductPage] = useState(0);
    const [totalProductPages, setTotalProductPages] = useState(0);
    const [searchTerm, setSearchTerm] = useState("");
    const token = Cookies.get("token");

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
                const pageData = await fetchProductsPage(getCached, page);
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
            const fetchedProducts = await fetchProductList(
                getCached,
                `products:search:${token || "public"}:${normalizedQuery}`,
                `/api/products/v1/search/${encodeURIComponent(normalizedQuery)}`,
                {
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                }
            );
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
    }, [getCached, token]);

    const loadCatalog = useCallback(async (query, page = 0, category = "", requestId) => {
        const normalizedQuery = query.trim();
        if (!normalizedQuery && !category) {
            try {
                const pageData = await fetchProductsPage(getCached, page);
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
            const fetchedProducts = await fetchProductList(
                getCached,
                category
                    ? `products:category:${category}`
                    : `products:search:${token || "public"}:${normalizedQuery}`,
                endpoint
            );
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
    }, [getCached, token]);

    useEffect(() => {
        const normalizedQuery = searchTerm.trim();
        const requestId = ++searchRequest.current;
        const debounceTimer = setTimeout(() => {
            setLoading(true);
            const finishLoading = () => {
                if (requestId === searchRequest.current) {
                    setLoading(false);
                }
            };
            const request = selectedCategory && !normalizedQuery
                ? loadCatalog("", productPage, selectedCategory, requestId)
                : searchProducts(normalizedQuery, productPage, requestId, selectedCategory);
            request.then(finishLoading, finishLoading);
        }, getProductSearchDelay(normalizedQuery));
        return () => clearTimeout(debounceTimer);
    }, [searchTerm, productPage, selectedCategory, searchProducts, loadCatalog]);

    useEffect(() => {
        let active = true;
        const loadCategories = async () => {
            try {
                const firstPage = await fetchProductsPage(getCached, 0, 100);
                const allProducts = [...firstPage.content];
                for (let page = 1; page < (firstPage.totalPages ?? 0); page += 1) {
                    const pageData = await fetchProductsPage(getCached, page, 100);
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
        void loadCategories();
        return () => {
            active = false;
        };
    }, [getCached]);

    return {
        products,
        loading,
        categories,
        selectedCategory,
        setSelectedCategory,
        productPage,
        setProductPage,
        totalProductPages,
        searchTerm,
        setSearchTerm,
    };
}
