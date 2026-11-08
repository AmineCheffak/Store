import assert from "node:assert/strict";
import test from "node:test";
import { getProductStock, hasUnavailableStock } from "./cartInventory.js";

test("reads stock from cart rows and nested product objects", () => {
    assert.equal(getProductStock({ stock: 3 }), 3);
    assert.equal(getProductStock({ product: { stock: "2" } }), 2);
});

test("blocks products with zero or unavailable stock", () => {
    assert.equal(hasUnavailableStock({ product: { stock: 0 } }), true);
    assert.equal(hasUnavailableStock({ stock: -1 }), true);
    assert.equal(hasUnavailableStock({ product: {} }), true);
    assert.equal(hasUnavailableStock({ product: { stock: 1 } }), false);
});
