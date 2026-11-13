import { useContext } from "react";
import { ApiCacheContext } from "@/context/apiCache";

export default function useApiCache() {
    const context = useContext(ApiCacheContext);
    if (!context) {
        throw new Error("useApiCache must be used within an ApiCacheProvider.");
    }
    return context;
}
