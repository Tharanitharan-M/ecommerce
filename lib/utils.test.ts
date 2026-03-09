import { describe, it, expect } from "vitest";
import { cn, formatPrice, formatDate, formatOrderNumber } from "./utils";

describe("cn", () => {
  it("merges class names correctly", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("handles conditional classes", () => {
    expect(cn("base", false && "hidden", "visible")).toBe("base visible");
  });

  it("merges tailwind classes with conflicting utilities", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("handles empty inputs", () => {
    expect(cn()).toBe("");
  });

  it("handles undefined and null", () => {
    expect(cn("base", undefined, null)).toBe("base");
  });
});

describe("formatPrice", () => {
  it("returns formatted string with default currency symbol", () => {
    expect(formatPrice(599.99)).toBe("$599.99");
  });

  it("handles zero", () => {
    expect(formatPrice(0)).toBe("$0.00");
  });

  it("handles null as zero", () => {
    expect(formatPrice(null)).toBe("$0.00");
  });

  it("handles undefined as zero", () => {
    expect(formatPrice(undefined)).toBe("$0.00");
  });

  it("uses custom currency when provided", () => {
    expect(formatPrice(99.5, "£")).toBe("£99.50");
  });

  it("formats decimal places to two digits", () => {
    expect(formatPrice(10)).toBe("$10.00");
    expect(formatPrice(10.1)).toBe("$10.10");
    expect(formatPrice(10.123)).toBe("$10.12");
  });

  it("handles negative amounts", () => {
    expect(formatPrice(-25.5)).toBe("$-25.50");
  });
});

describe("formatDate", () => {
  it("returns fallback when date is null", () => {
    expect(formatDate(null)).toBe("Date unknown");
  });

  it("returns fallback when date is undefined", () => {
    expect(formatDate(undefined)).toBe("Date unknown");
  });

  it("returns custom fallback when provided", () => {
    expect(formatDate(null, "long", "N/A")).toBe("N/A");
  });

  it("formats date with long format by default", () => {
    const result = formatDate("2025-01-15T12:00:00.000Z");
    expect(result).toMatch(/January/);
    expect(result).toMatch(/15/);
    expect(result).toMatch(/2025/);
  });

  it("formats date with short format", () => {
    const result = formatDate("2025-01-15T12:00:00.000Z", "short");
    expect(result).toMatch(/Jan/);
    expect(result).toMatch(/15/);
  });

  it("formats date with datetime format", () => {
    const result = formatDate("2025-01-15T14:30:00.000Z", "datetime");
    expect(result).toMatch(/January/);
    expect(result).toMatch(/15/);
    expect(result).toMatch(/2025/);
    expect(result).toMatch(/\d{1,2}:\d{2}/);
  });
});

describe("formatOrderNumber", () => {
  it("returns last segment after final hyphen", () => {
    expect(formatOrderNumber("ORD-2024-ABC123")).toBe("ABC123");
  });

  it("returns N/A when orderNumber is null", () => {
    expect(formatOrderNumber(null)).toBe("N/A");
  });

  it("returns N/A when orderNumber is undefined", () => {
    expect(formatOrderNumber(undefined)).toBe("N/A");
  });

  it("handles order number with single segment", () => {
    expect(formatOrderNumber("ABC123")).toBe("ABC123");
  });

  it("handles order number with multiple hyphens", () => {
    expect(formatOrderNumber("ORD-2024-01-XYZ789")).toBe("XYZ789");
  });

  it("handles empty string", () => {
    expect(formatOrderNumber("")).toBe("N/A");
  });
});
