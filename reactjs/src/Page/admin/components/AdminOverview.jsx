import { DollarSign, Package, ShoppingBag, Users } from "lucide-react";
import { StatCard } from "../../../Component/Ui";
import { BarList, ChartCard, ColumnChart, DonutChart } from "./Charts";

function formatMoney(value) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
    }).format(value);
}

export default function AdminOverview({
    products,
    orders,
    clients,
    productsLoading,
    ordersLoading,
    clientsLoading,
    totalRevenue,
    weekData,
    categoryData,
    statusData,
}) {
    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Package} label="Products" value={products.length} loading={productsLoading} />
                <StatCard icon={ShoppingBag} label="Orders" value={orders.length} loading={ordersLoading} />
                <StatCard icon={Users} label="Clients" value={clients.length} loading={clientsLoading} />
                <StatCard icon={DollarSign} label="Revenue" value={formatMoney(totalRevenue)} loading={ordersLoading} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <ChartCard title="Orders" subtitle="Last 7 days">
                    <ColumnChart
                        data={weekData.map((day) => ({ label: day.label, value: day.orders }))}
                        color="#131921"
                    />
                </ChartCard>

                <ChartCard title="Revenue" subtitle="Last 7 days">
                    <ColumnChart
                        data={weekData.map((day) => ({ label: day.label, value: day.revenue }))}
                        color="#febd69"
                        format={formatMoney}
                    />
                </ChartCard>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <ChartCard title="Products by category" subtitle="Top categories in your catalog">
                    <BarList data={categoryData} />
                </ChartCard>

                <ChartCard title="Orders by status" subtitle="All time">
                    <DonutChart data={statusData} />
                </ChartCard>
            </div>
        </div>
    );
}
