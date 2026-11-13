function getOrderDate(order) {
    return order.createdAt ?? order.createdDate ?? order.orderDate ?? order.date ?? null;
}

function getOrderTotal(order) {
    return Number(order.totalPrice ?? order.total ?? order.totalAmount ?? order.amount ?? 0) || 0;
}

export function groupCount(items, getKey, limit = 6) {
    const counts = new Map();
    items.forEach((item) => {
        const key = getKey(item) || "Unknown";
        counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return [...counts.entries()]
        .map(([label, value]) => ({ label: String(label), value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, limit);
}

export function lastSevenDays(orders) {
    const days = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - offset);
        days.push({
            key: date.toDateString(),
            label: date.toLocaleDateString("en-US", { weekday: "short" }),
            orders: 0,
            revenue: 0,
        });
    }

    orders.forEach((order) => {
        const rawDate = getOrderDate(order);
        if (!rawDate) return;
        const date = new Date(rawDate);
        if (Number.isNaN(date.getTime())) return;
        const day = days.find((item) => item.key === date.toDateString());
        if (day) {
            day.orders += 1;
            day.revenue += getOrderTotal(order);
        }
    });

    return days;
}

export function getTotalRevenue(orders) {
    return orders.reduce((total, order) => total + getOrderTotal(order), 0);
}
