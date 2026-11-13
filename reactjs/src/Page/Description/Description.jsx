import { useState } from "react";
import { useParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/section/Footer";
import useHomeAccount from "@/hooks/useHomeAccount";
import ProductGallery from "./ProductGallery";
import ProductInformation from "./ProductInformation";
import useProductDetails from "./useProductDetails";

export default function Description() {
    const { id } = useParams();
    const { product, loading, error } = useProductDetails();
    const { client, orders, token, handleAddOrder } = useHomeAccount();
    const [searchTerm, setSearchTerm] = useState("");

    return (
        <>
            <Header
                token={token}
                client={client}
                orderCount={orders.length}
                searchTerm={searchTerm}
                onSearchTermChange={setSearchTerm}
                onSearch={setSearchTerm}
            />
            <main className="min-h-[65vh] px-4 pb-16 pt-28 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl">
                    {loading ? (
                        <div className="grid animate-pulse gap-10 md:grid-cols-2">
                            <div className="min-h-80 rounded-2xl bg-zinc-100" />
                            <div className="space-y-5 py-8">
                                <div className="h-4 w-24 rounded bg-zinc-100" />
                                <div className="h-9 w-3/4 rounded bg-zinc-100" />
                                <div className="h-6 w-28 rounded bg-zinc-100" />
                                <div className="h-24 rounded bg-zinc-100" />
                            </div>
                        </div>
                    ) : error ? (
                        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
                            {error}
                        </div>
                    ) : product ? (
                        <div className="grid gap-10 md:grid-cols-2 md:gap-14">
                            <ProductGallery key={id} product={product} />
                            <ProductInformation product={product} onAddToCart={handleAddOrder} />
                        </div>
                    ) : null}
                </div>
            </main>
            <Footer />
        </>
    );
}
