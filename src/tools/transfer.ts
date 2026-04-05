import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { MainClient } from "binance";
import { z } from "zod";
import { formatBinanceError } from "../errors.js";

export function registerTransferTools(server: McpServer, client: MainClient) {
  server.tool(
    "universal_transfer",
    "Transfer assets between wallets (Spot, Margin, Futures, Funding, Options)",
    {
      type: z.string().describe("Transfer type, e.g. MAIN_MARGIN, MARGIN_MAIN, MAIN_UMFUTURE"),
      asset: z.string().describe("Asset to transfer, e.g. USDT"),
      amount: z.number().describe("Amount to transfer"),
      fromSymbol: z.string().optional().describe("Required for isolated margin transfers"),
      toSymbol: z.string().optional().describe("Required for isolated margin transfers"),
    },
    async (params) => {
      try {
        const result = await client.submitUniversalTransfer(params as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );
}
