import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import useApiCache from "@/hooks/useApiCache";

export default function useProductDetails() {
    const { id } = useParams();
    const { getCached } = useApiCache();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadProduct() {
            setLoading(true);
            setError("");
            try {
                const fetchedProduct = await getCached(`products:detail:${id}`, async () => {
                    const response = await fetch(`/api/products/v1/${encodeURIComponent(id)}`);
                    if (!response.ok) {
                        throw new Error("Failed to load product details.");
                    }
                    const result = await response.json();
                    const data = result?.data || result?.product || result;
                    if (!data || typeof data !== "object" || !data.id) {
                        throw new Error("The server returned invalid product details.");
                    }
                    return data;
                });
                if (active) {
                    setProduct(fetchedProduct);
                }
            } catch (loadError) {
                if (active) {
                    console.error(loadError);
                    setError(loadError.message || "Could not load this product.");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        void loadProduct();
        return () => {
            active = false;
        };
    }, [getCached, id]);

    return { product, loading, error };
}
