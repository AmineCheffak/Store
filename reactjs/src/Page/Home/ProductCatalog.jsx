import Cart from "@/components/Cart";
import { LoaderCircle } from "lucide-react";

export default function ProductCatalog({
    products,
    loading,
    categories,
    selectedCategory,
    setSelectedCategory,
    productPage,
    setProductPage,
    totalProductPages,
    handleAddOrder,
}) {
    return (
        <section id="products" className="scroll-mt-24 px-5 py-8 sm:px-6 lg:px-8">
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-black">Our Products</h1>
                <p className="mt-2 text-sm text-gray-600">Browse our products, organized by category.</p>
            </div>
            <h2 className="mb-3 text-lg font-semibold text-gray-900">Shop by category</h2>
            <div
                className="category-scrollbar mb-6 flex flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-2"
                aria-label="Filter products by category"
            >
                <button
                    type="button"
                    onClick={() => {
                        setSelectedCategory("");
                        setProductPage(0);
                    }}
                    aria-pressed={!selectedCategory}
                    className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${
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
                        className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${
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
            {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-500" role="status">
                    <LoaderCircle size={18} className="animate-spin" />
                    Loading products...
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:mx-6">
                    {Array.isArray(products) && products.map((product) => (
                        <Cart key={product.id} product={product} onClick={() => handleAddOrder(product)} />
                    ))}
                </div>
            )}
            {!loading && products.length === 0 && (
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
    );
}
