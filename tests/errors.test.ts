import { describe, expect, test } from "bun:test";
import { formatBinanceError } from "../src/errors";

describe("formatBinanceError", () => {
  test("returns correct shape with isError and content", () => {
    const result = formatBinanceError({ code: -9999, message: "test" });
    expect(result.isError).toBe(true);
    expect(result.content).toHaveLength(1);
    expect(result.content[0].type).toBe("text");
  });

  test("maps -1013 to LOT_SIZE hint", () => {
    const result = formatBinanceError({ code: -1013, message: "Invalid quantity" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-1013);
    expect(parsed.hint).toContain("LOT_SIZE");
  });

  test("maps -1021 to timestamp sync hint", () => {
    const result = formatBinanceError({ code: -1021, message: "Timestamp" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-1021);
    expect(parsed.hint).toContain("retry");
  });

  test("maps -2010 to insufficient balance hint", () => {
    const result = formatBinanceError({ code: -2010, message: "Insufficient balance" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-2010);
    expect(parsed.hint).toContain("get_account_info");
  });

  test("maps -2011 to unknown order hint", () => {
    const result = formatBinanceError({ code: -2011, message: "Unknown order" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-2011);
    expect(parsed.hint).toContain("filled or canceled");
  });

  test("maps -1102 to missing parameter hint", () => {
    const result = formatBinanceError({ code: -1102, message: "Missing param" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-1102);
    expect(parsed.hint).toContain("required parameters");
  });

  test("returns generic hint for unmapped error codes", () => {
    const result = formatBinanceError({ code: -5555, message: "Something else" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-5555);
    expect(parsed.hint).toContain("documentation");
  });

  test("handles error with msg instead of message", () => {
    const result = formatBinanceError({ code: -1013, msg: "Bad quantity" } as any);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.message).toBe("Bad quantity");
  });

  test("handles null/undefined error gracefully", () => {
    const result = formatBinanceError(null);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-1);
    expect(parsed.message).toContain("unknown");
  });
});
