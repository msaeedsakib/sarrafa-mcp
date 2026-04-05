import { MainClient } from "binance";

export function createBinanceClient(): MainClient {
  const apiKey = process.env.BINANCE_API_KEY;
  const apiSecret = process.env.BINANCE_API_SECRET;

  if (!apiKey) {
    console.error("BINANCE_API_KEY environment variable is required");
    process.exit(1);
  }

  if (!apiSecret) {
    console.error("BINANCE_API_SECRET environment variable is required");
    process.exit(1);
  }

  return new MainClient({
    api_key: apiKey,
    api_secret: apiSecret,
  });
}
