import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { MainClient } from "binance";

describe("createBinanceClient", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.BINANCE_API_KEY = "test-key";
    process.env.BINANCE_API_SECRET = "test-secret";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  test("returns MainClient instance when both env vars are set", async () => {
    const { createBinanceClient } = await import("../src/client");
    const client = createBinanceClient();
    expect(client).toBeInstanceOf(MainClient);
  });

  test("exits when BINANCE_API_KEY is missing", async () => {
    delete process.env.BINANCE_API_KEY;
    const mockExit = mock(() => {
      throw new Error("process.exit called");
    });
    const originalExit = process.exit;
    process.exit = mockExit as any;

    try {
      const { createBinanceClient } = await import("../src/client");
      expect(() => createBinanceClient()).toThrow("process.exit called");
      expect(mockExit).toHaveBeenCalledWith(1);
    } finally {
      process.exit = originalExit;
    }
  });

  test("exits when BINANCE_API_SECRET is missing", async () => {
    delete process.env.BINANCE_API_SECRET;
    const mockExit = mock(() => {
      throw new Error("process.exit called");
    });
    const originalExit = process.exit;
    process.exit = mockExit as any;

    try {
      const { createBinanceClient } = await import("../src/client");
      expect(() => createBinanceClient()).toThrow("process.exit called");
      expect(mockExit).toHaveBeenCalledWith(1);
    } finally {
      process.exit = originalExit;
    }
  });
});
