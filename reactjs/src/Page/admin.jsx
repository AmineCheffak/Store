import { useCallback, useEffect, useMemo, useState } from "react";
import {
    LayoutDashboard,
    Package,
    ShoppingBag,
    Users,
} from "lucide-react";
import api, { getApiErrorMessage } from "../utils/api";
import { fetchList, getImageList, matchesSearch } from "../utils/Adminhelpers";
import ProductsTable from "@/components/admin/ProductsTable";
import ProductForm from "@/components/admin/ProductForm";
import OrdersTable from "@/components/admin/OrdersTable";
import OrderDetailsModal from "@/components/admin/OrderDetailsModal";
import ProductDetailsModal from "@/components/admin/ProductDetailsModal";
import ClientsTable from "@/components/admin/ClientsTable";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminOverview from "@/components/admin/AdminOverview";
import { getTotalRevenue, groupCount, lastSevenDays } from "@/components/admin/dashboardData";
import useApiCache from "@/hooks/useApiCache";

const emptyForm = {
    name: "",
    description: "",
    stock: "",
    category: "",
    price: "",
    images: "",
};

const TABS = [
    { key: "overview", label: "Overview", icon: LayoutDashboard, title: "Overview", subtitle: "Store performance at a glance." },
    { key: "products", label: "Products", icon: Package, title: "Products", subtitle: "Create, edit and manage your catalog." },
    { key: "orders", label: "Orders", icon: ShoppingBag, title: "Orders", subtitle: "Track and confirm customer orders." },
    { key: "clients", label: "Clients", icon: Users, title: "Clients", subtitle: "Everyone registered on your store." },
];

const PRODUCTS_PER_PAGE = 5;

/* ---------- API ---------- */

async function fetchProductsPage(page, size = 100) {
    const response = await api.get("/products/v1", { params: { page, size } });
    const pageData = response.data?.data;
    if (!Array.isArray(pageData?.content)) {
        throw new Error("The server returned an invalid product page.");
    }
    return pageData;
}

async function fetchAllProducts() {
    const firstPage = await fetchProductsPage(0);
    const allProducts = [...firstPage.content];
    for (let page = 1; page < (firstPage.totalPages ?? 0); page += 1) {
        const pageData = await fetchProductsPage(page);
        allProducts.push(...pageData.content);
    }
    return allProducts;
}

export default function Admin() {
    const { invalidate } = useApiCache();
    const [activeTab, setActiveTab] = useState("overview");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [products, setProducts] = useState([]);
    const [productSearch, setProductSearch] = useState("");
    const [productPage, setProductPage] = useState(0);
    const [orders, setOrders] = useState([]);
    const [clients, setClients] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingProductId, setEditingProductId] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [productsLoading, setProductsLoading] = useState(true);
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [clientsLoading, setClientsLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [productsError, setProductsError] = useState("");
    const [ordersError, setOrdersError] = useState("");
    const [clientsError, setClientsError] = useState("");
    const [formError, setFormError] = useState("");
    const [updatingOrderId, setUpdatingOrderId] = useState(null);
    const [processingClientId, setProcessingClientId] = useState(null);

    const filteredProducts = useMemo(
        () => products.filter((product) => matchesSearch(product, productSearch)),
        [products, productSearch]
    );
    const filteredProductPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
    const visibleProducts = filteredProducts.slice(
        productPage * PRODUCTS_PER_PAGE,
        (productPage + 1) * PRODUCTS_PER_PAGE
    );

    /* ---------- chart data ---------- */

    const weekData = useMemo(() => lastSevenDays(orders), [orders]);
    const totalRevenue = useMemo(() => getTotalRevenue(orders), [orders]);
    const categoryData = useMemo(() => groupCount(products, (p) => p.category), [products]);
    const statusData = useMemo(() => groupCount(orders, (o) => o.status), [orders]);

    /* ---------- loaders ---------- */

    const loadProducts = useCallback(async () => {
        setProductsLoading(true);
        setProductsError("");
        try {
            const allProducts = await fetchAllProducts();
            setProducts(allProducts);
            setProductPage((currentPage) =>
                Math.min(currentPage, Math.max(Math.ceil(allProducts.length / PRODUCTS_PER_PAGE) - 1, 0))
            );
        } catch (error) {
            setProductsError(getApiErrorMessage(error));
        } finally {
            setProductsLoading(false);
        }
    }, []);

    const loadOrders = useCallback(async () => {
        setOrdersLoading(true);
        setOrdersError("");
        try {
            setOrders(await fetchList("/orders/v1", "order"));
        } catch (error) {
            setOrdersError(getApiErrorMessage(error));
        } finally {
            setOrdersLoading(false);
        }
    }, []);

    const loadClients = useCallback(async () => {
        setClientsLoading(true);
        setClientsError("");
        try {
            setClients(await fetchList("/auth/v1", "client"));
        } catch (error) {
            setClientsError(getApiErrorMessage(error));
        } finally {
            setClientsLoading(false);
        }
    }, []);

    /* initial load: products, orders, clients (needed for the overview charts) */
    useEffect(() => {
        let active = true;

        fetchAllProducts()
            .then((allProducts) => active && setProducts(allProducts))
            .catch((error) => active && setProductsError(getApiErrorMessage(error)))
            .finally(() => active && setProductsLoading(false));

        fetchList("/orders/v1", "order")
            .then((orderList) => active && setOrders(orderList))
            .catch((error) => active && setOrdersError(getApiErrorMessage(error)))
            .finally(() => active && setOrdersLoading(false));

        fetchList("/auth/v1", "client")
            .then((clientList) => active && setClients(clientList))
            .catch((error) => active && setClientsError(getApiErrorMessage(error)))
            .finally(() => active && setClientsLoading(false));

        return () => {
            active = false;
        };
    }, []);

    /* ---------- handlers ---------- */

    const handleDeleteOrder = async (order) => {
        if (!window.confirm(`Delete order #${String(order.id).slice(0, 8)}? This cannot be undone.`)) {
            return;
        }

        setOrdersError("");
        try {
            await api.delete(`/orders/v1/${order.id}`);
            if (selectedOrder?.id === order.id) {
                setSelectedOrder(null);
            }
            await loadOrders();
        } catch (error) {
            setOrdersError(getApiErrorMessage(error));
        }
    };

    const handleOrderStatusChange = async (order, status) => {
        setUpdatingOrderId(order.id);
        setOrdersError("");
        try {
            const response = await api.put(`/orders/v1/${order.id}/status`, { status });
            const updatedOrder = response.data?.data;
            if (!updatedOrder) {
                throw new Error("The server did not return the updated order.");
            }
            setOrders((currentOrders) =>
                currentOrders.map((currentOrder) =>
                    currentOrder.id === updatedOrder.id
                        ? { ...currentOrder, ...updatedOrder, client: currentOrder.client }
                        : currentOrder
                )
            );
            setSelectedOrder((currentOrder) =>
                currentOrder?.id === updatedOrder.id
                    ? { ...currentOrder, ...updatedOrder, client: currentOrder.client }
                    : currentOrder
            );
            return updatedOrder;
        } catch (error) {
            throw new Error(getApiErrorMessage(error), { cause: error });
        } finally {
            setUpdatingOrderId(null);
        }
    };

    const handleClientRoleChange = async (client, role) => {
        if (role === "ADMIN") {
            const clientName = [client.firstName, client.lastName].filter(Boolean).join(" ")
                || client.username
                || client.id;
            if (!window.confirm(`Grant administrator access to ${clientName}?`)) {
                return;
            }
        }

        setProcessingClientId(client.id);
        setClientsError("");
        try {
            const response = await api.patch(`/auth/v1/${client.id}/role`, { role });
            const updatedClient = response.data?.data;
            if (!updatedClient) {
                throw new Error("The server did not return the updated client.");
            }
            setClients((currentClients) =>
                currentClients.map((currentClient) =>
                    currentClient.id === updatedClient.id ? updatedClient : currentClient
                )
            );
        } catch (error) {
            const errorMessage = getApiErrorMessage(error);
            await loadClients();
            setClientsError(errorMessage);
        } finally {
            setProcessingClientId(null);
        }
    };

    const handleDeleteClient = async (client) => {
        const clientName = [client.firstName, client.lastName].filter(Boolean).join(" ")
            || client.username
            || client.id;
        if (!window.confirm(
            `Delete ${clientName}? This also permanently deletes their orders and cart items.`
        )) {
            return;
        }

        setProcessingClientId(client.id);
        setClientsError("");
        try {
            await api.delete(`/auth/v1/${client.id}`);
            setClients((currentClients) => currentClients.filter((currentClient) => currentClient.id !== client.id));
            await loadOrders();
        } catch (error) {
            setClientsError(getApiErrorMessage(error));
        } finally {
            setProcessingClientId(null);
        }
    };

    const handleTabChange = async (tab) => {
        setActiveTab(tab);
        setSidebarOpen(false);
        if (tab === "orders") {
            await loadOrders();
        } else if (tab === "clients") {
            await loadClients();
        }
    };

    const resetForm = () => {
        setForm(emptyForm);
        setEditingProductId(null);
        setFormError("");
    };

    const handleEdit = (product) => {
        setEditingProductId(product.id);
        setForm({
            name: product.name ?? "",
            description: product.description ?? "",
            stock: String(product.stock ?? ""),
            category: product.category ?? "",
            price: String(product.price ?? ""),
            images: Array.isArray(product.images) ? product.images.join("\n") : "",
        });
        setFormError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const images = getImageList(form.images);
        if (!images.length) {
            setFormError("Add at least one product image URL.");
            return;
        }

        setSaving(true);
        setFormError("");
        const product = {
            name: form.name.trim(),
            description: form.description.trim(),
            stock: Number(form.stock),
            category: form.category.trim(),
            price: Number(form.price),
            images,
        };

        try {
            if (editingProductId) {
                await api.put(`/products/v1/${editingProductId}`, product);
            } else {
                await api.post("/products/v1", product);
            }
            invalidate("products:");
            resetForm();
            await loadProducts();
        } catch (error) {
            setFormError(getApiErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (product) => {
        if (!window.confirm(`Delete "${product.name}"? This action cannot be undone.`)) {
            return;
        }

        setProductsError("");
        try {
            await api.delete(`/products/v1/${product.id}`);
            invalidate("products:");
            if (editingProductId === product.id) {
                resetForm();
            }
            await loadProducts();
        } catch (error) {
            setProductsError(getApiErrorMessage(error));
        }
    };

    const closeOrderDetails = useCallback(() => setSelectedOrder(null), []);
    const closeProductDetails = useCallback(() => setSelectedProduct(null), []);
    const currentTab = TABS.find((tab) => tab.key === activeTab) ?? TABS[0];
    const counts = { products: products.length, orders: orders.length, clients: clients.length };

    /* ---------- UI ---------- */

    return (
        <div className="min-h-screen bg-zinc-50">
            <AdminSidebar
                tabs={TABS}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                counts={counts}
                open={sidebarOpen}
                onOpen={() => setSidebarOpen(true)}
                onClose={() => setSidebarOpen(false)}
            />

            {/* Main */}
            <main className="px-4 pb-16 pt-20 sm:px-6 lg:pl-72 lg:pr-8 lg:pt-8">
                <div className="mx-auto max-w-7xl">
                    <header className="mb-8">
                        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">{currentTab.title}</h1>
                        <p className="mt-1.5 text-sm text-zinc-500">{currentTab.subtitle}</p>
                    </header>

                    {activeTab === "overview" && (
                        <AdminOverview
                            products={products}
                            orders={orders}
                            clients={clients}
                            productsLoading={productsLoading}
                            ordersLoading={ordersLoading}
                            clientsLoading={clientsLoading}
                            totalRevenue={totalRevenue}
                            weekData={weekData}
                            categoryData={categoryData}
                            statusData={statusData}
                        />
                    )}

                    {activeTab === "products" && (
                        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(340px,1fr)]">
                            <ProductsTable
                                products={visibleProducts}
                                loading={productsLoading}
                                error={productsError}
                                page={productPage}
                                totalPages={filteredProductPages}
                                totalItems={filteredProducts.length}
                                searchTerm={productSearch}
                                onSearchChange={(search) => {
                                    setProductSearch(search);
                                    setProductPage(0);
                                }}
                                onPageChange={setProductPage}
                                onRefresh={loadProducts}
                                onDetails={setSelectedProduct}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                            />
                            <ProductForm
                                form={form}
                                setForm={setForm}
                                editingProductId={editingProductId}
                                saving={saving}
                                formError={formError}
                                onSubmit={handleSubmit}
                                onCancel={resetForm}
                            />
                        </div>
                    )}

                    {activeTab === "orders" && (
                        <OrdersTable
                            orders={orders}
                            products={products}
                            loading={ordersLoading}
                            error={ordersError}
                            onRefresh={loadOrders}
                            onDetails={setSelectedOrder}
                            onDelete={handleDeleteOrder}
                            onStatusChange={handleOrderStatusChange}
                            updatingOrderId={updatingOrderId}
                        />
                    )}

                    {activeTab === "clients" && (
                        <ClientsTable
                            clients={clients}
                            loading={clientsLoading}
                            error={clientsError}
                            onRefresh={loadClients}
                            onRoleChange={handleClientRoleChange}
                            onDelete={handleDeleteClient}
                            processingClientId={processingClientId}
                        />
                    )}
                </div>
            </main>

            {selectedOrder && (
                <OrderDetailsModal
                    key={selectedOrder.id}
                    order={selectedOrder}
                    catalogProducts={products}
                    onClose={closeOrderDetails}
                    onStatusChanged={handleOrderStatusChange}
                    updatingOrderId={updatingOrderId}
                />
            )}
            {selectedProduct && (
                <ProductDetailsModal product={selectedProduct} onClose={closeProductDetails} />
            )}
        </div>
    );
}