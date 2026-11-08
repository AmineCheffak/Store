function getProduct(row) {
    return row?.product && typeof row.product === "object" ? row.product : row;
}

export function getProductStock(row) {
    const stock = getProduct(row)?.stock;
    if (stock === null || stock === undefined || stock === "") {
        return null;
    }

    const parsedStock = Number(stock);
    return Number.isFinite(parsedStock) ? parsedStock : null;
}

export function hasUnavailableStock(row) {
    const stock = getProductStock(row);
    return stock === null || stock <= 0;
}
