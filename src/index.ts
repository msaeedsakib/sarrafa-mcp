#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createBinanceClient } from "./client.js";
import { registerReadingTools } from "./tools/reading.js";
import { registerTradingTools } from "./tools/trading.js";
import { registerTransferTools } from "./tools/transfer.js";

const server = new McpServer({
  name: "sarrafa-mcp",
  version: "0.1.0",
});

const client = createBinanceClient();

registerReadingTools(server, client);
registerTradingTools(server, client);
registerTransferTools(server, client);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
