import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyCompact, initials } from "./format";
import { parseAmount } from "./utils";

describe("formatting", () => {
  it("formats money with the currency symbol", () => {
    expect(formatMoney(142500)).toBe("₦142,500");
    expect(formatMoney(-4200)).toBe("-₦4,200");
    expect(formatMoney(20, "USD")).toBe("$20");
    expect(formatMoneyCompact(1500)).toBe("₦1.5k");
  });

  it("parses typed amounts", () => {
    expect(parseAmount("1,500")).toBe(1500);
    expect(parseAmount("₦ 2000")).toBe(2000);
    expect(parseAmount("")).toBeNull();
  });

  it("derives initials", () => {
    expect(initials("King Designs")).toBe("KD");
    expect(initials("  ")).toBe("?");
  });
});
