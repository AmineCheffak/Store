import assert from "node:assert/strict";
import test from "node:test";
import { normalizeOrderHistory } from "./orderHistory.js";

test("normalizes the order history response returned by the API", () => {
    const orders = [{ id: "order-1", products: [] }];

    assert.deepEqual(normalizeOrderHistory({ data: orders }), orders);
    assert.deepEqual(normalizeOrderHistory({ data: { content: orders } }), orders);
    assert.deepEqual(normalizeOrderHistory({ orders }), orders);
});

test("rejects unexpected order history response shapes", () => {
    assert.equal(normalizeOrderHistory({ data: { message: "unexpected" } }), null);
});
