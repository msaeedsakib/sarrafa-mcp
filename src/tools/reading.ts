import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { MainClient } from "binance";
import { z } from "zod";
import { formatBinanceError } from "../errors.js";

const READ_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: true,
} as const;

export function registerReadingTools(server: McpServer, client: MainClient) {
  server.tool(
    "get_account_info",
    "Get current account information including balances, permissions, and commission rates",
    { omitZeroBalances: z.boolean().optional().describe("When true, only returns non-zero balances") },
    async ({ omitZeroBalances }) => {
      try {
        const result = await client.getAccountInformation({ omitZeroBalances });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_account_status",
    "Get account status (normal or locked)",
    {},
    async () => {
      try {
        const result = await client.getAccountStatus();
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_api_permissions",
    "Get current API key permissions and restrictions",
    {},
    async () => {
      try {
        const result = await client.getApiKeyPermissions();
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_trade_fee",
    "Get trading fee rates for a symbol or all symbols",
    { symbol: z.string().optional().describe("Trading pair, e.g. BTCUSDT. Omit for all") },
    async ({ symbol }) => {
      try {
        const result = await client.getTradeFee(symbol ? { symbol } : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_ticker_price",
    "Get latest price for one or all trading symbols",
    { symbol: z.string().optional().describe("Trading pair, e.g. BTCUSDT. Omit for all symbols") },
    async ({ symbol }) => {
      try {
        const result = await client.getSymbolPriceTicker(symbol ? { symbol } : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_ticker_24hr",
    "Get 24-hour price change statistics for one or all symbols",
    { symbol: z.string().optional().describe("Trading pair, e.g. BTCUSDT. Omit for all symbols") },
    async ({ symbol }) => {
      try {
        const result = symbol
          ? await client.get24hrChangeStatistics({ symbol })
          : await client.get24hrChangeStatistics();
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_order_book",
    "Get order book depth (bids and asks) for a symbol",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      limit: z.union([
        z.literal(5), z.literal(10), z.literal(20), z.literal(50),
        z.literal(100), z.literal(500), z.literal(1000), z.literal(5000),
      ]).optional().describe("Number of entries. Valid: 5, 10, 20, 50, 100, 500, 1000, 5000"),
    },
    async ({ symbol, limit }) => {
      try {
        const result = await client.getOrderBook({ symbol, limit });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_klines",
    "Get candlestick/kline data for a symbol",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      interval: z.enum([
        "1s", "1m", "3m", "5m", "15m", "30m",
        "1h", "2h", "4h", "6h", "8h", "12h",
        "1d", "3d", "1w", "1M",
      ]).describe("Kline interval"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      limit: z.number().optional().describe("Number of results, default 500, max 1000"),
    },
    async (params) => {
      try {
        const result = await client.getKlines(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_recent_trades",
    "Get recent trades for a symbol",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      limit: z.number().optional().describe("Number of results, default 500, max 1000"),
    },
    async ({ symbol, limit }) => {
      try {
        const result = await client.getRecentTrades({ symbol, limit });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_exchange_info",
    "Get exchange trading rules, symbol info, and filters",
    {
      symbol: z.string().optional().describe("Single trading pair, e.g. BTCUSDT"),
      symbols: z.array(z.string()).optional().describe("Array of trading pairs"),
      permissions: z.string().optional().describe("Filter by permissions, e.g. SPOT,MARGIN"),
    },
    async ({ symbol, symbols, permissions }) => {
      try {
        const params: { symbol?: string; symbols?: string[]; permissions?: string } = {};
        if (symbol) params.symbol = symbol;
        if (symbols) params.symbols = symbols;
        if (permissions) params.permissions = permissions;
        const result = await client.getExchangeInfo(
          Object.keys(params).length > 0 ? params : undefined,
        );
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_avg_price",
    "Get current average price for a symbol",
    { symbol: z.string().describe("Trading pair, e.g. BTCUSDT") },
    async ({ symbol }) => {
      try {
        const result = await client.getAvgPrice({ symbol });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_book_ticker",
    "Get best bid/ask price and quantity for one or all symbols",
    { symbol: z.string().optional().describe("Trading pair, e.g. BTCUSDT. Omit for all symbols") },
    async ({ symbol }) => {
      try {
        const result = await client.getSymbolOrderBookTicker(symbol ? { symbol } : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_order",
    "Query a specific order by orderId or origClientOrderId",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      orderId: z.number().optional().describe("Order ID"),
      origClientOrderId: z.string().optional().describe("Original client order ID"),
    },
    async (params) => {
      try {
        const result = await client.getOrder(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_open_orders",
    "Get all open orders, optionally filtered by symbol",
    { symbol: z.string().optional().describe("Trading pair. Omit for all symbols") },
    async ({ symbol }) => {
      try {
        const result = await client.getOpenOrders(symbol ? { symbol } : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_all_orders",
    "Get all orders for a symbol (active, canceled, filled)",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      orderId: z.number().optional().describe("Order ID to start from"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      limit: z.number().optional().describe("Number of results, default 500, max 1000"),
    },
    async (params) => {
      try {
        const result = await client.getAllOrders(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_my_trades",
    "Get trade history for a symbol",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      orderId: z.number().optional().describe("Filter by order ID"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      fromId: z.number().optional().describe("Trade ID to start from"),
      limit: z.number().optional().describe("Number of results, default 500, max 1000"),
    },
    async (params) => {
      try {
        const result = await client.getAccountTradeList(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_deposit_history",
    "Get deposit history, optionally filtered by coin or status",
    {
      coin: z.string().optional().describe("Coin symbol, e.g. BTC"),
      status: z.enum(["0", "1", "2", "6", "7", "8"]).optional().describe("0=pending, 1=success, 6=credited"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      limit: z.number().optional().describe("Number of results"),
    },
    async ({ coin, status, startTime, endTime, limit }) => {
      try {
        const result = await client.getDepositHistory({ coin, status, startTime, endTime, limit });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_withdraw_history",
    "Get withdrawal history, optionally filtered by coin or status",
    {
      coin: z.string().optional().describe("Coin symbol, e.g. BTC"),
      status: z.enum(["0", "1", "2", "3", "4", "5", "6"]).optional().describe("0=email sent, 1=cancelled, 2=awaiting, 3=rejected, 4=processing, 5=failure, 6=completed"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      limit: z.number().optional().describe("Number of results"),
    },
    async ({ coin, status, startTime, endTime, limit }) => {
      try {
        const result = await client.getWithdrawHistory({ coin, status, startTime, endTime, limit });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_asset_detail",
    "Get asset details including fees and limits",
    { asset: z.string().optional().describe("Asset symbol, e.g. BTC. Omit for all assets") },
    async ({ asset }) => {
      try {
        const result = await client.getAssetDetail(asset ? { asset } : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_all_coins_info",
    "Get all coin network information including deposit/withdraw details",
    {},
    async () => {
      try {
        const result = await client.getBalances();
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_margin_account",
    "Get cross margin account details including balances and margin level",
    {},
    async () => {
      try {
        const result = await client.queryCrossMarginAccountDetails();
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_margin_all_assets",
    "Get all assets available for margin trading",
    {},
    async () => {
      try {
        const result = await client.getAllMarginAssets();
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_margin_all_pairs",
    "Get all cross margin trading pairs",
    {},
    async () => {
      try {
        const result = await client.getAllCrossMarginPairs();
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_margin_price_index",
    "Get margin price index for a symbol",
    { symbol: z.string().describe("Trading pair, e.g. BTCUSDT") },
    async ({ symbol }) => {
      try {
        const result = await client.queryMarginPriceIndex({ symbol });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_isolated_margin_account",
    "Get isolated margin account info for specified symbols",
    { symbols: z.string().optional().describe("Comma-separated symbols, max 5, e.g. BTCUSDT,ETHUSDT") },
    async ({ symbols }) => {
      try {
        const result = await client.getIsolatedMarginAccountInfo(symbols ? { symbols } : undefined);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_margin_open_orders",
    "Get open margin orders, optionally filtered by symbol",
    { symbol: z.string().optional().describe("Trading pair. Omit for all symbols") },
    async ({ symbol }) => {
      try {
        const result = await client.queryMarginAccountOpenOrders({ symbol: symbol ?? "" });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_margin_all_orders",
    "Get all margin orders for a symbol (active, canceled, filled)",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      orderId: z.number().optional().describe("Order ID to start from"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      limit: z.number().optional().describe("Number of results, default 500, max 1000"),
    },
    async (params) => {
      try {
        const result = await client.queryMarginAccountAllOrders(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_margin_my_trades",
    "Get margin trade history for a symbol",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      isIsolated: z.boolean().optional().describe("True for isolated margin"),
      orderId: z.number().optional().describe("Filter by order ID"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      fromId: z.number().optional().describe("Trade ID to start from"),
      limit: z.number().optional().describe("Number of results, default 500, max 1000"),
    },
    async ({ symbol, isIsolated, orderId, startTime, endTime, fromId, limit }) => {
      try {
        const result = await client.queryMarginAccountTradeList({
          symbol,
          isIsolated: isIsolated ? "TRUE" : undefined,
          orderId,
          startTime,
          endTime,
          fromId,
          limit,
        });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "get_transfer_history",
    "Get universal transfer history between wallets",
    {
      type: z.string().describe("Transfer type, e.g. MAIN_MARGIN, MARGIN_MAIN"),
      startTime: z.number().optional().describe("Start time in milliseconds"),
      endTime: z.number().optional().describe("End time in milliseconds"),
      current: z.number().optional().describe("Page number, starting from 1"),
      size: z.number().optional().describe("Page size, default 10, max 100"),
    },
    async (params) => {
      try {
        const result = await client.getUniversalTransferHistory(params as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );
}
