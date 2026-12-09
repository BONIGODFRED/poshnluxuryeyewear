import { test } from "node:test";
import { strict as assert } from "node:assert";
import { allowOfflineWorker, canSendOnlineOrder, publicCataloguePattern, publicNavigationPath } from "./offline-policy";

test("published shop supports reopening without data, but preview and development never register", () => {
  assert.equal(allowOfflineWorker("poshnluxuryeyewear.lovable.app", true, false, false), true);
  assert.equal(allowOfflineWorker("shop.example.com", true, false, false), true);
  for (const host of ["id-preview--abc.lovable.app", "id-preview-6--abc.lovable.app", "preview-a12--shop.gpt-eng.com", "project--abc-dev.lovable.app", "live--261c920c-e41b-4c81-a0b6-965cd86028a4.team.lovable.app", "test.lovableproject.com", "beta.lovable.dev"]) {
    assert.equal(allowOfflineWorker(host, true, false, false), false, host);
  }
  assert.equal(allowOfflineWorker("localhost", false, false, false), false);
  assert.equal(allowOfflineWorker("poshnluxuryeyewear.lovable.app", true, true, false), false);
  assert.equal(allowOfflineWorker("poshnluxuryeyewear.lovable.app", true, false, true), false);
});

test("orders wait for an internet connection", () => {
  assert.equal(canSendOnlineOrder(false), false);
  assert.equal(canSendOnlineOrder(true), true);
});

test("offline copies include only public product lists and photos, never owner records or accounts", () => {
  const pattern = publicCataloguePattern("https://cloud.example.com");
  assert.equal(pattern.test("https://cloud.example.com/rest/v1/products?select=id%2Cname%2Cdescription%2Cprice_cedis%2Cin_stock%2Csort_order%2Ccreated_at%2Cstock_qty&order=sort_order.asc"), true);
  assert.equal(pattern.test("https://cloud.example.com/rest/v1/products?select=image_url&id=eq.frame1"), true);
  for (const path of ["/rest/v1/orders?select=*", "/auth/v1/user", "/rest/v1/products?select=*", "/rest/v1/chat_messages?select=*", "/rest/v1/reviews?select=*"]) {
    assert.equal(pattern.test(`https://cloud.example.com${path}`), false);
  }
  assert.equal(pattern.test("https://other.example.com/rest/v1/products?select=image_url"), false);
});

test("only the shop and the bag can be reopened without data", () => {
  assert.equal(publicNavigationPath("/"), "/");
  assert.equal(publicNavigationPath("/cart"), "/cart");
  assert.equal(publicNavigationPath("/cart/"), "/cart");
  for (const path of ["/dashboard", "/chat", "/chat/thread-1", "/auth", "/api/chat", "/reviews"]) {
    assert.equal(publicNavigationPath(path), null, path);
  }
});