import { describe, expect, it } from "vitest";
import { MAX_PRICE_SATANG, formatSatang, parseBahtToSatang, satangToBahtInput } from "./money";

describe("parseBahtToSatang", () => {
  it("parses whole and fractional baht exactly", () => {
    expect(parseBahtToSatang("419")).toBe(41900);
    expect(parseBahtToSatang("99.5")).toBe(9950);
    expect(parseBahtToSatang("99.50")).toBe(9950);
    expect(parseBahtToSatang("0.01")).toBe(1);
    expect(parseBahtToSatang("1,299.99")).toBe(129999);
    expect(parseBahtToSatang("  35  ")).toBe(3500);
  });
  it("avoids float rounding errors", () => {
    // 0.29 * 100 === 28.999999999999996 in floating point
    expect(parseBahtToSatang("0.29")).toBe(29);
    expect(parseBahtToSatang("4.35")).toBe(435);
    expect(parseBahtToSatang("1.005")).toBeNull(); // more than 2 decimals
  });
  it("rejects invalid, zero, negative and out-of-range values", () => {
    for (const bad of ["", "abc", "-10", "0", "0.00", "1e3", "12.", ".5", "1.2.3", "฿100", "Infinity", "NaN"]) {
      expect(parseBahtToSatang(bad), bad).toBeNull();
    }
    for (const bad of ["1,29,9", ",,5", "1,2345", "12,34.5", ",100", "100,"]) {
      expect(parseBahtToSatang(bad), bad).toBeNull();
    }
    expect(parseBahtToSatang("12,345,678")).toBeNull(); // over the cap
    expect(parseBahtToSatang("1,000,000.50")).toBe(100000050);
    expect(parseBahtToSatang("10000000")).toBe(MAX_PRICE_SATANG);
    expect(parseBahtToSatang("10000000.01")).toBeNull();
    expect(parseBahtToSatang("99999999999999999999")).toBeNull();
  });
});

describe("satangToBahtInput", () => {
  it("round-trips through parseBahtToSatang", () => {
    for (const s of [1, 9, 10, 99, 100, 9950, 41900, 129999, MAX_PRICE_SATANG]) {
      expect(parseBahtToSatang(satangToBahtInput(s))).toBe(s);
    }
    expect(satangToBahtInput(41900)).toBe("419");
    expect(satangToBahtInput(9905)).toBe("99.05");
  });
});

describe("formatSatang", () => {
  it("formats THB with two decimals", () => {
    expect(formatSatang(132417)).toBe("฿1,324.17");
    expect(formatSatang(1)).toBe("฿0.01");
    expect(formatSatang(0)).toBe("฿0.00");
  });
});
