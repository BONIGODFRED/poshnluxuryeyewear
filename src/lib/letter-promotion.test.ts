import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { getLetterPromotionDay, getLetterPromotionReveal } from "./letter-promotion";

describe("Christmas letter promotion timing in Accra", () => {
  test("reveals three letters daily and completes POSH EYEWEAR N LUXURY by December 25", () => {
    const expected = ["POS", "HEY", "EWE", "ARN", "LUX", "URY"];
    let collected = "";
    for (const [index, letters] of expected.entries()) {
      const reveal = getLetterPromotionReveal(Date.parse(`2026-12-${20 + index}T00:02:00Z`));
      assert.deepEqual(reveal, { day: index + 1, letters });
      collected += reveal?.letters ?? "";
    }
    assert.equal(collected, "POSH EYEWEAR N LUXURY".replaceAll(" ", ""));
  });
  test("returns no letters outside a reveal window", () => {
    assert.equal(getLetterPromotionReveal(Date.parse("2026-12-20T00:05:00Z")), null);
    assert.equal(getLetterPromotionReveal(Date.parse("2026-12-19T00:02:00Z")), null);
    assert.equal(getLetterPromotionReveal(Date.parse("2026-12-26T00:02:00Z")), null);
  });
  test("starts at midnight December 20 and ends after December 25", () => {
    assert.equal(getLetterPromotionDay(Date.parse("2026-12-19T23:59:59Z")), null);
    for (let day = 20; day <= 25; day++) {
      assert.equal(getLetterPromotionDay(Date.parse(`2026-12-${day}T00:00:00Z`)), day - 19);
    }
    assert.equal(getLetterPromotionDay(Date.parse("2026-12-26T00:00:00Z")), null);
  });
  test("stays visible until but not including 12:05 a.m. each day", () => {
    for (let day = 20; day <= 25; day++) {
      assert.equal(getLetterPromotionDay(Date.parse(`2026-12-${day}T00:04:59.999Z`)), day - 19);
      assert.equal(getLetterPromotionDay(Date.parse(`2026-12-${day}T00:05:00Z`)), null);
      assert.equal(getLetterPromotionDay(Date.parse(`2026-12-${day}T12:00:00Z`)), null);
    }
  });
  test("uses Accra time regardless of a visitor's timezone", () => {
    assert.equal(getLetterPromotionDay(Date.parse("2026-12-19T19:02:00-05:00")), 1);
    assert.equal(getLetterPromotionDay(Date.parse("2026-12-20T00:02:00+03:00")), null);
  });
  test("does not silently repeat a prize promotion in other years", () => {
    assert.equal(getLetterPromotionDay(Date.parse("2027-12-20T00:02:00Z")), null);
    assert.equal(getLetterPromotionDay(Date.parse("2026-11-20T00:02:00Z")), null);
    assert.equal(getLetterPromotionDay(NaN), null);
  });
});