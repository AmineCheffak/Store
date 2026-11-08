export function normalizeOrderHistory(payload) {
    const data = payload?.data;
    if (Array.isArray(data)) {
        return data;
    }
    if (Array.isArray(data?.content)) {
        return data.content;
    }

    const orders = payload?.orders;
    return Array.isArray(orders) ? orders : null;
}
