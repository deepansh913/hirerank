import { describe, it, expect } from "vitest";
import { sanitizeCsvCell, toCsv } from "@/lib/security/csv";

describe("CSV export safety", () => {
  it("neutralises formula-injection leading characters", () => {
    expect(sanitizeCsvCell("=1+1")).toBe("'=1+1");
    expect(sanitizeCsvCell("+cmd")).toBe("'+cmd");
    expect(sanitizeCsvCell("-2+3")).toBe("'-2+3");
    expect(sanitizeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(sanitizeCsvCell("\t=1")).toBe("'\t=1");
    expect(sanitizeCsvCell("\r=1")).toBe("'\r=1");
  });

  it("leaves normal values untouched", () => {
    expect(sanitizeCsvCell("Alice")).toBe("Alice");
    expect(sanitizeCsvCell(42)).toBe("42");
    expect(sanitizeCsvCell(null)).toBe("");
    expect(sanitizeCsvCell(undefined)).toBe("");
    expect(sanitizeCsvCell("a=b")).toBe("a=b"); // only leading char matters
  });

  it("toCsv quotes cells containing commas, quotes and newlines", () => {
    const csv = toCsv(["A", "B"], [["hello, world", 'say "hi"'], ["line1\nline2", "plain"]]);
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("A,B");
    expect(lines[1]).toBe('"hello, world","say ""hi"""');
    expect(csv).toContain('"line1\nline2"');
  });

  it("toCsv serialises objects and dates safely", () => {
    const csv = toCsv(["x"], [[{ a: 1 }], [new Date("2026-01-01T00:00:00Z")]]);
    expect(csv).toContain('"{""a"":1}"');
    expect(csv).toContain("2026-01-01T00:00:00.000Z");
  });
});
