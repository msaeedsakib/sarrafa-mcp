import { beforeEach, describe, expect, mock, test } from "bun:test";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { MainClient } from "binance";
import { registerReadingTools } from "../../src/tools/reading";

function createMockClient() {
  return {
    getAccountInformation: mock(() => Promise.resolve({ balances: [], permissions: [] })),
    getAccountStatus: mock(() => Promise.resolve({ data: "Normal" })),
    getApiKeyPermissions: mock(() => Promise.resolve({ ipRestrict: false })),
    getTradeFee: mock(() => Promise.resolve([{ symbol: "BTCUSDT", makerCommission: "0.001" }])),
    getSymbolPriceTicker: mock(() => Promise.resolve({ symbol: "BTCUSDT", price: "50000" })),
    get24hrChangeStatistics: mock(() => Promise.resolve({ symbol: "BTCUSDT", priceChange: "100" })),
    getOrderBook: mock(() => Promise.resolve({ bids: [], asks: [] })),
    getKlines: mock(() => Promise.resolve([])),
    getRecentTrades: mock(() => Promise.resolve([])),
    getExchangeInfo: mock(() => Promise.resolve({ symbols: [] })),
    getAvgPrice: mock(() => Promise.resolve({ mins: 5, price: "50000" })),
    getSymbolOrderBookTicker: mock(() => Promise.resolve({ symbol: "BTCUSDT", bidPrice: "49999" })),
    getOrder: mock(() => Promise.resolve({ orderId: 1, status: "FILLED" })),
    getOpenOrders: mock(() => Promise.resolve([])),
    getAllOrders: mock(() => Promise.resolve([])),
    getAccountTradeList: mock(() => Promise.resolve([])),
    getDepositHistory: mock(() => Promise.resolve([])),
    getWithdrawHistory: mock(() => Promise.resolve([])),
    getAssetDetail: mock(() => Promise.resolve({})),
    getBalances: mock(() => Promise.resolve([])),
    queryCrossMarginAccountDetails: mock(() => Promise.resolve({ totalAssetOfBtc: "1.0" })),
    getAllMarginAssets: mock(() => Promise.resolve([])),
    getAllCrossMarginPairs: mock(() => Promise.resolve([])),
    queryMarginPriceIndex: mock(() => Promise.resolve({ symbol: "BTCUSDT", price: "50000" })),
    getIsolatedMarginAccountInfo: mock(() => Promise.resolve({ assets: [] })),
    queryMarginAccountOpenOrders: mock(() => Promise.resolve([])),
    queryMarginAccountAllOrders: mock(() => Promise.resolve([])),
    queryMarginAccountTradeList: mock(() => Promise.resolve([])),
    getUniversalTransferHistory: mock(() => Promise.resolve({ total: 0, rows: [] })),
  } as unknown as MainClient;
}

function getTools(server: McpServer) {
  return (server as any)._registeredTools as Record<string, { handler: (params: any) => Promise<any> }>;
}

describe("Reading Tools", () => {
  let server: McpServer;
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    server = new McpServer({ name: "test", version: "0.0.1" });
    client = createMockClient();
    registerReadingTools(server, client as unknown as MainClient);
  });

  test("registers all 29 reading tools", () => {
    const tools = getTools(server);
    const expectedTools = [
      "get_account_info", "get_account_status", "get_api_permissions", "get_trade_fee",
      "get_ticker_price", "get_ticker_24hr", "get_order_book", "get_klines",
      "get_recent_trades", "get_exchange_info", "get_avg_price", "get_book_ticker",
      "get_order", "get_open_orders", "get_all_orders", "get_my_trades",
      "get_deposit_history", "get_withdraw_history", "get_asset_detail", "get_all_coins_info",
      "get_margin_account", "get_margin_all_assets", "get_margin_all_pairs",
      "get_margin_price_index", "get_isolated_margin_account", "get_margin_open_orders",
      "get_margin_all_orders", "get_margin_my_trades", "get_transfer_history",
    ];
    for (const name of expectedTools) {
      expect(tools[name]).toBeDefined();
    }
    expect(Object.keys(tools).length).toBe(29);
  });

  test("get_account_info calls client and returns result", async () => {
    const tool = getTools(server)["get_account_info"];
    const result = await tool.handler({ omitZeroBalances: true });
    expect(client.getAccountInformation).toHaveBeenCalledWith({ omitZeroBalances: true });
    expect(result.content[0].type).toBe("text");
    expect(JSON.parse(result.content[0].text)).toHaveProperty("balances");
  });

  test("get_ticker_price calls client with symbol", async () => {
    const tool = getTools(server)["get_ticker_price"];
    const result = await tool.handler({ symbol: "BTCUSDT" });
    expect(client.getSymbolPriceTicker).toHaveBeenCalledWith({ symbol: "BTCUSDT" });
    expect(result.content[0].type).toBe("text");
  });

  test("get_ticker_price calls client without symbol", async () => {
    const tool = getTools(server)["get_ticker_price"];
    await tool.handler({});
    expect(client.getSymbolPriceTicker).toHaveBeenCalledWith(undefined);
  });

  test("get_order_book calls client with params", async () => {
    const tool = getTools(server)["get_order_book"];
    await tool.handler({ symbol: "ETHUSDT", limit: 100 });
    expect(client.getOrderBook).toHaveBeenCalledWith({ symbol: "ETHUSDT", limit: 100 });
  });

  test("get_klines calls client with params", async () => {
    const tool = getTools(server)["get_klines"];
    await tool.handler({ symbol: "BTCUSDT", interval: "1h" });
    expect(client.getKlines).toHaveBeenCalledWith({ symbol: "BTCUSDT", interval: "1h" });
  });

  test("get_order calls client with orderId", async () => {
    const tool = getTools(server)["get_order"];
    await tool.handler({ symbol: "BTCUSDT", orderId: 12345 });
    expect(client.getOrder).toHaveBeenCalledWith({ symbol: "BTCUSDT", orderId: 12345 });
  });

  test("get_all_orders passes all params", async () => {
    const tool = getTools(server)["get_all_orders"];
    await tool.handler({ symbol: "BTCUSDT", limit: 100 });
    expect(client.getAllOrders).toHaveBeenCalledWith({ symbol: "BTCUSDT", limit: 100 });
  });

  test("get_margin_my_trades converts isIsolated boolean to string", async () => {
    const tool = getTools(server)["get_margin_my_trades"];
    await tool.handler({ symbol: "BTCUSDT", isIsolated: true });
    expect(client.queryMarginAccountTradeList).toHaveBeenCalledWith(
      expect.objectContaining({ symbol: "BTCUSDT", isIsolated: "TRUE" }),
    );
  });

  test("handles Binance API errors gracefully", async () => {
    const failingClient = createMockClient();
    (failingClient.getAccountInformation as any).mockImplementation(() =>
      Promise.reject({ code: -2010, message: "Insufficient balance" }),
    );
    const errorServer = new McpServer({ name: "test-error", version: "0.0.1" });
    registerReadingTools(errorServer, failingClient as unknown as MainClient);
    const tool = getTools(errorServer)["get_account_info"];
    const result = await tool.handler({});
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-2010);
    expect(parsed.hint).toContain("get_account_info");
  });
});
