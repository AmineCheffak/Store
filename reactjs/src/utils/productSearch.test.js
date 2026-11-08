import assert from "node:assert/strict";
import test from "node:test";
import {
    filterProducts,
    getProductSearchDelay,
    shouldSearchProductsRemotely,
} from "./productSearch.js";

const products = [
    { id: "1", name: "Razer Mouse", description: "Gaming mouse", category: "Accessories" },
    { id: "2", name: "Logitech Webcam", description: "HD video", category: "Accessories" },
    { id: "3", name: "Samsung SSD", description: "Fast storage", category: "Storage" },
];

test("filters loaded products locally by name, description, and category", () => {
    assert.deepEqual(filterProducts(products, "RAZER").map(({ id }) => id), ["1"]);
    assert.deepEqual(filterProducts(products, "video").map(({ id }) => id), ["2"]);
    assert.deepEqual(filterProducts(products, "storage").map(({ id }) => id), ["3"]);
});

test("applies category filter together with the local text search", () => {
    assert.deepEqual(filterProducts(products, "webcam", "accessories").map(({ id }) => id), ["2"]);
    assert.deepEqual(filterProducts(products, "webcam", "Storage"), []);
    assert.deepEqual(filterProducts(products, "", "storage").map(({ id }) => id), ["3"]);
});

test("uses backend search only when a query has at least two characters and no local match", () => {
    assert.equal(shouldSearchProductsRemotely("zz", []), true);
    assert.equal(shouldSearchProductsRemotely("z", []), false);
    assert.equal(shouldSearchProductsRemotely("  ", []), false);
    assert.equal(shouldSearchProductsRemotely("mouse", [products[0]]), false);
});

test("debounces searches of two or more characters by 300ms", () => {
    assert.equal(getProductSearchDelay(""), 0);
    assert.equal(getProductSearchDelay("a"), 0);
    assert.equal(getProductSearchDelay("ab"), 300);
    assert.equal(getProductSearchDelay("  ab  "), 300);
});
