import Header from "@/components/Header";
import Footer from "@/section/Footer";
import HeroStore from "./HeroStore";
import ProductCatalog from "./ProductCatalog";
import useHomeAccount from "@/hooks/useHomeAccount";
import useHomeCatalog from "@/hooks/useHomeCatalog";

export default function Home() {
    const { client, orders, token, handleAddOrder } = useHomeAccount();
    const {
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
    } = useHomeCatalog();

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
                <HeroStore products={products} />
            </div>
            <ProductCatalog
                products={products}
                loading={loading}
                categories={categories}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                productPage={productPage}
                setProductPage={setProductPage}
                totalProductPages={totalProductPages}
                handleAddOrder={handleAddOrder}
            />
            <Footer />
        </>
    );
}
