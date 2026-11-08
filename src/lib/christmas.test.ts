import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { isChristmasSeason } from "./christmas";

describe("Christmas decorations follow December 1 in Accra", () => {
  test("stay off now and immediately before December 1", () => {
    assert.equal(isChristmasSeason(Date.parse("2026-11-08T07:11:00Z")), false);
    assert.equal(isChristmasSeason(Date.parse("2026-11-30T23:59:59Z")), false);
  });
  test("return at midnight December 1, even though Christmas is 24 days away", () => {
    assert.equal(isChristmasSeason(Date.parse("2026-12-01T00:00:00Z")), true);
  });
  test("remain during Christmas and reset outside December each year", () => {
    assert.equal(isChristmasSeason(Date.parse("2026-12-25T12:00:00Z")), true);
    assert.equal(isChristmasSeason(Date.parse("2027-01-01T00:00:00Z")), false);
    assert.equal(isChristmasSeason(Date.parse("2027-12-01T00:00:00Z")), true);
  });
});