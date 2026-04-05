import { beforeEach, describe, expect, mock, test } from "bun:test";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { MainClient } from "binance";
import { registerTradingTools } from "../../src/tools/trading";

function createMockClient() {
  return {
    submitNewOrder: mock(() => Promise.resolve({ orderId: 1, status: "NEW" })),
    cancelOrder: mock(() => Promise.resolve({ orderId: 1, status: "CANCELED" })),
    cancelAllSymbolOrders: mock(() => Promise.resolve([])),
    replaceOrder: mock(() => Promise.resolve({ orderId: 2, status: "NEW" })),
    submitNewOCO: mock(() => Promise.resolve({ orderListId: 1 })),
    submitNewOrderListOTO: mock(() => Promise.resolve({ orderListId: 2 })),
    submitNewOrderListOTOCO: mock(() => Promise.resolve({ orderListId: 3 })),
    submitMarginAccountBorrowRepay: mock(() => Promise.resolve({ tranId: 123 })),
    marginAccountNewOrder: mock(() => Promise.resolve({ orderId: 10, status: "NEW" })),
    marginAccountCancelOrder: mock(() => Promise.resolve({ orderId: 10, status: "CANCELED" })),
    marginAccountCancelOpenOrders: mock(() => Promise.resolve([])),
    isolatedMarginAccountTransfer: mock(() => Promise.resolve({ tranId: 456 })),
  } as unknown as MainClient;
}

function getTools(server: McpServer) {
  return (server as any)._registeredTools as Record<string, { handler: (params: any) => Promise<any> }>;
}

describe("Trading Tools", () => {
  let server: McpServer;
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    server = new McpServer({ name: "test", version: "0.0.1" });
    client = createMockClient();
    registerTradingTools(server, client as unknown as MainClient);
  });

  test("registers all 13 trading tools", () => {
    const tools = getTools(server);
    const expectedTools = [
      "place_order", "cancel_order", "cancel_all_orders", "cancel_replace_order",
      "place_oco_order", "place_oto_order", "place_otoco_order",
      "margin_borrow", "margin_repay", "place_margin_order",
      "cancel_margin_order", "cancel_all_margin_orders", "isolated_margin_transfer",
    ];
    for (const name of expectedTools) {
      expect(tools[name]).toBeDefined();
    }
    expect(Object.keys(tools).length).toBe(13);
  });

  test("place_order calls submitNewOrder", async () => {
    const tool = getTools(server)["place_order"];
    const result = await tool.handler({ symbol: "BTCUSDT", side: "BUY", type: "MARKET", quantity: 0.001 });
    expect(client.submitNewOrder).toHaveBeenCalled();
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.orderId).toBe(1);
  });

  test("cancel_order calls cancelOrder", async () => {
    const tool = getTools(server)["cancel_order"];
    await tool.handler({ symbol: "BTCUSDT", orderId: 12345 });
    expect(client.cancelOrder).toHaveBeenCalledWith(
      expect.objectContaining({ symbol: "BTCUSDT", orderId: 12345 }),
    );
  });

  test("cancel_all_orders calls cancelAllSymbolOrders", async () => {
    const tool = getTools(server)["cancel_all_orders"];
    await tool.handler({ symbol: "BTCUSDT" });
    expect(client.cancelAllSymbolOrders).toHaveBeenCalledWith({ symbol: "BTCUSDT" });
  });

  test("cancel_replace_order calls replaceOrder", async () => {
    const tool = getTools(server)["cancel_replace_order"];
    await tool.handler({
      symbol: "BTCUSDT", side: "BUY", type: "LIMIT",
      cancelReplaceMode: "STOP_ON_FAILURE", cancelOrderId: 123,
    });
    expect(client.replaceOrder).toHaveBeenCalled();
  });

  test("place_oco_order calls submitNewOCO", async () => {
    const tool = getTools(server)["place_oco_order"];
    await tool.handler({ symbol: "BTCUSDT", side: "SELL", quantity: 1, price: 50000, stopPrice: 49000 });
    expect(client.submitNewOCO).toHaveBeenCalled();
  });

  test("margin_borrow calls submitMarginAccountBorrowRepay with BORROW type", async () => {
    const tool = getTools(server)["margin_borrow"];
    await tool.handler({ asset: "USDT", amount: 100, symbol: "BTCUSDT" });
    expect(client.submitMarginAccountBorrowRepay).toHaveBeenCalledWith(
      expect.objectContaining({ asset: "USDT", amount: 100, type: "BORROW" }),
    );
  });

  test("margin_repay calls submitMarginAccountBorrowRepay with REPAY type", async () => {
    const tool = getTools(server)["margin_repay"];
    await tool.handler({ asset: "USDT", amount: 50, symbol: "BTCUSDT" });
    expect(client.submitMarginAccountBorrowRepay).toHaveBeenCalledWith(
      expect.objectContaining({ asset: "USDT", amount: 50, type: "REPAY" }),
    );
  });

  test("place_margin_order calls marginAccountNewOrder", async () => {
    const tool = getTools(server)["place_margin_order"];
    await tool.handler({ symbol: "BTCUSDT", side: "BUY", type: "MARKET", quantity: 0.01 });
    expect(client.marginAccountNewOrder).toHaveBeenCalled();
  });

  test("isolated_margin_transfer calls isolatedMarginAccountTransfer", async () => {
    const tool = getTools(server)["isolated_margin_transfer"];
    await tool.handler({
      asset: "USDT", symbol: "BTCUSDT",
      transFrom: "SPOT", transTo: "ISOLATED_MARGIN", amount: 100,
    });
    expect(client.isolatedMarginAccountTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        asset: "USDT", symbol: "BTCUSDT",
        transFrom: "SPOT", transTo: "ISOLATED_MARGIN", amount: 100,
      }),
    );
  });

  test("handles Binance API errors gracefully", async () => {
    const failingClient = createMockClient();
    (failingClient.submitNewOrder as any).mockImplementation(() =>
      Promise.reject({ code: -2010, message: "Insufficient balance" }),
    );
    const errorServer = new McpServer({ name: "test-error", version: "0.0.1" });
    registerTradingTools(errorServer, failingClient as unknown as MainClient);
    const tool = getTools(errorServer)["place_order"];
    const result = await tool.handler({ symbol: "BTCUSDT", side: "BUY", type: "MARKET", quantity: 1 });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-2010);
  });
});
