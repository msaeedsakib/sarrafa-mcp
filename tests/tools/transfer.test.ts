import { beforeEach, describe, expect, mock, test } from "bun:test";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { MainClient } from "binance";
import { registerTransferTools } from "../../src/tools/transfer";

function createMockClient() {
  return {
    submitUniversalTransfer: mock(() => Promise.resolve({ tranId: 789 })),
  } as unknown as MainClient;
}

function getTools(server: McpServer) {
  return (server as any)._registeredTools as Record<string, { handler: (params: any) => Promise<any> }>;
}

describe("Transfer Tools", () => {
  let server: McpServer;
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    server = new McpServer({ name: "test", version: "0.0.1" });
    client = createMockClient();
    registerTransferTools(server, client as unknown as MainClient);
  });

  test("registers universal_transfer tool", () => {
    const tools = getTools(server);
    expect(tools["universal_transfer"]).toBeDefined();
    expect(Object.keys(tools).length).toBe(1);
  });

  test("universal_transfer calls submitUniversalTransfer with correct params", async () => {
    const tool = getTools(server)["universal_transfer"];
    const result = await tool.handler({
      type: "MAIN_MARGIN",
      asset: "USDT",
      amount: 100,
    });
    expect(client.submitUniversalTransfer).toHaveBeenCalled();
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.tranId).toBe(789);
  });

  test("universal_transfer passes optional fromSymbol and toSymbol", async () => {
    const tool = getTools(server)["universal_transfer"];
    await tool.handler({
      type: "ISOLATEDMARGIN_MARGIN",
      asset: "BTC",
      amount: 0.5,
      fromSymbol: "BTCUSDT",
      toSymbol: "ETHUSDT",
    });
    expect(client.submitUniversalTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "ISOLATEDMARGIN_MARGIN",
        asset: "BTC",
        amount: 0.5,
        fromSymbol: "BTCUSDT",
        toSymbol: "ETHUSDT",
      }),
    );
  });

  test("handles Binance API errors gracefully", async () => {
    const failingClient = createMockClient();
    (failingClient.submitUniversalTransfer as any).mockImplementation(() =>
      Promise.reject({ code: -2010, message: "Insufficient balance" }),
    );
    const errorServer = new McpServer({ name: "test-error", version: "0.0.1" });
    registerTransferTools(errorServer, failingClient as unknown as MainClient);
    const tool = getTools(errorServer)["universal_transfer"];
    const result = await tool.handler({ type: "MAIN_MARGIN", asset: "USDT", amount: 100 });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(-2010);
  });
});
