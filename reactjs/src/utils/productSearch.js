export const PRODUCT_SEARCH_DEBOUNCE_MS = 300;
export const MIN_PRODUCT_SEARCH_LENGTH = 2;

export function getProductSearchDelay(query) {
    const queryLength = Array.from(query.trim()).length;
    return queryLength >= MIN_PRODUCT_SEARCH_LENGTH ? PRODUCT_SEARCH_DEBOUNCE_MS : 0;
}

export function filterProducts(products, query, category = "") {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const normalizedCategory = category.toLocaleLowerCase();

    return products.filter((product) => {
        const matchesCategory =
            !normalizedCategory || product.category?.toLocaleLowerCase() === normalizedCategory;
        const matchesQuery =
            !normalizedQuery ||
            [product.name, product.description, product.category]
                .some((value) => value?.toLocaleLowerCase().includes(normalizedQuery));

        return matchesCategory && matchesQuery;
    });
}

export function shouldSearchProductsRemotely(query, localMatches) {
    const queryLength = Array.from(query.trim()).length;
    return queryLength >= MIN_PRODUCT_SEARCH_LENGTH && localMatches.length === 0;
}
