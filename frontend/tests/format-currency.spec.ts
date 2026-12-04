import { describe, expect, it } from "bun:test";
import { formatCurrencyFromCents, formatCurrencyFromReais } from "../src/utils/format-currency";

describe("format-currency (Fichas)", () => {
  it("formats cents as Fichas", () => {
    expect(formatCurrencyFromCents("2000")).toBe("20,00 Fichas");
    expect(formatCurrencyFromCents("100")).toBe("1,00 Ficha");
    expect(formatCurrencyFromCents("0")).toBe("0,00 Fichas");
  });

  it("formats decimal values as Fichas", () => {
    expect(formatCurrencyFromReais(1234.5)).toBe("1.234,50 Fichas");
    expect(formatCurrencyFromReais(1)).toBe("1,00 Ficha");
  });
});
