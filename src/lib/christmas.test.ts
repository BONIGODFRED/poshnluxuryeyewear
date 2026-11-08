import { describe, expect, test } from "bun:test";
import { isChristmasSeason } from "./christmas";

describe("Christmas decorations follow December 1 in Accra", () => {
  test("stay off now and immediately before December 1", () => {
    expect(isChristmasSeason(Date.parse("2026-11-08T07:11:00Z"))).toBe(false);
    expect(isChristmasSeason(Date.parse("2026-11-30T23:59:59Z"))).toBe(false);
  });
  test("return at midnight December 1, even though Christmas is 24 days away", () => {
    expect(isChristmasSeason(Date.parse("2026-12-01T00:00:00Z"))).toBe(true);
  });
  test("remain during Christmas and reset outside December each year", () => {
    expect(isChristmasSeason(Date.parse("2026-12-25T12:00:00Z"))).toBe(true);
    expect(isChristmasSeason(Date.parse("2027-01-01T00:00:00Z"))).toBe(false);
    expect(isChristmasSeason(Date.parse("2027-12-01T00:00:00Z"))).toBe(true);
  });
});