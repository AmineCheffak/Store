import api from "./api";

export function getImageList(images) {
    return images.split(/[\n,]/).map((image) => image.trim()).filter(Boolean);
}

// Kayjib awel tswira mn string wla array (strings wla objects fihom url/src)
export function getFirstImage(images) {
    if (!images) {
        return null;
    }
    if (typeof images === "string") {
        return getImageList(images)[0] || null;
    }
    if (Array.isArray(images) && images.length > 0) {
        const first = images[0];
        return typeof first === "string" ? first : first?.url || first?.src || null;
    }
    return null;
}

export function formatDate(value) {
    if (!value) {
        return "—";
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export function formatPrice(value) {
    return `$${Number(value ?? 0).toFixed(2)}`;
}

export function getClientName(client) {
    if (!client || typeof client !== "object") {
        return client || "—";
    }
    const name = [client.firstName, client.lastName].filter(Boolean).join(" ");
    return name || client.username || client.id || "—";
}

export function matchesSearch(value, query) {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) {
        return true;
    }

    const searchableText = (function flatten(item) {
        if (item == null) {
            return "";
        }
        if (Array.isArray(item)) {
            return item.map(flatten).join(" ");
        }
        if (typeof item === "object") {
            return Object.values(item).map(flatten).join(" ");
        }
        return String(item);
    })(value).toLocaleLowerCase();

    return searchableText.includes(normalizedQuery);
}

export async function fetchList(endpoint, label) {
    const response = await api.get(endpoint);
    if (!Array.isArray(response.data?.data)) {
        throw new Error(`The server returned an invalid ${label} list.`);
    }
    return response.data.data;
}

// Kayredd l produits dyal commande b shakl wa7ed.
// L backend kayrje3 f kol produit ghir { id, status }, donc name/image/price
// kay-t-jibo mn GET /products/v1/{id} (f OrderDetailsModal).
export function getOrderItems(order) {
    const raw =
        order?.orderProducts ?? order?.products ?? order?.items ?? order?.orderItems ?? order?.lines ?? [];

    if (!Array.isArray(raw)) {
        return [];
    }

    const mapped = raw.map((item, index) => {
        // Ila l list fiha ghir les ids (strings)
        if (typeof item === "string") {
            return {
                key: `${item}-${index}`,
                productId: item,
                name: null,
                category: "",
                image: null,
                quantity: 1,
                price: null,
                status: null,
            };
        }

        const rawProduct = item?.product;
        const productObj = rawProduct && typeof rawProduct === "object" ? rawProduct : null;
        // L item nefsso imken ykoun howa l produit (3ndo name)
        const source = productObj ?? (item?.name ? item : {});

        const productId =
            productObj?.id ??
            (typeof rawProduct === "string" ? rawProduct : null) ??
            item?.productId ??
            item?.product_id ??
            item?.id ?? // { id, status }: l id howa id dyal l produit
            null;

        const price = item?.price ?? item?.unitPrice ?? source?.price;

        return {
            key: item?.id ?? productId ?? index,
            productId,
            name: source?.name ?? null,
            category: source?.category ?? "",
            image: getFirstImage(source?.images),
            quantity: Number(item?.quantity ?? item?.qty ?? 1),
            price: price == null ? null : Number(price),
            status: item?.status ?? item?.STATUS ?? null,
        };
    });

    // Nefs l produit mkrrr f l commande -> kan-jem3oh w kan-zido quantité
    const merged = new Map();
    mapped.forEach((item, index) => {
        const mergeKey = item.productId ? `${item.productId}|${item.status ?? ""}` : `row-${index}`;
        const existing = merged.get(mergeKey);
        if (existing) {
            existing.quantity += item.quantity;
        } else {
            merged.set(mergeKey, { ...item, key: mergeKey });
        }
    });

    return [...merged.values()];
}