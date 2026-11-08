import { test } from "node:test";
import { strict as assert } from "node:assert";
import { orderFeaturedProducts } from "./product-order";

test("first four products are Purple lens, Ash black dots, Ash black orange dots, Chocolate brown", () => {
  const products = [
    { id: "other-1", name: "Other frame" },
    { id: "6a2059df-9fd1-4acb-b79b-39416b80d9d3", name: "Chocolate brown" },
    { id: "0ea6b809-c6de-4934-aa64-5be92068d70b", name: "Ash black orange dots" },
    { id: "10fa326e-7fed-47ef-bcc7-574b929bc509", name: "Ash black dots" },
    { id: "74d0f069-887e-44be-b4cf-d65c8d0db277", name: "Purple lens" },
    { id: "other-2", name: "Another frame" },
  ];
  assert.deepEqual(orderFeaturedProducts(products).map(p => p.name), [
    "Purple lens", "Ash black dots", "Ash black orange dots", "Chocolate brown", "Other frame", "Another frame",
  ]);
  assert.equal(products[0]?.name, "Other frame");
});