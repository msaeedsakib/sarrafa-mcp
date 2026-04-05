import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { MainClient } from "binance";
import { z } from "zod";
import { formatBinanceError } from "../errors.js";

const DESTRUCTIVE_ANNOTATIONS = {
  destructiveHint: true,
  readOnlyHint: false,
  openWorldHint: true,
} as const;

export function registerTradingTools(server: McpServer, client: MainClient) {
  server.tool(
    "place_order",
    "Place a new spot order (market, limit, stop-loss, take-profit, limit-maker)",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      side: z.enum(["BUY", "SELL"]).describe("Order side"),
      type: z.enum([
        "LIMIT", "MARKET", "STOP_LOSS", "STOP_LOSS_LIMIT",
        "TAKE_PROFIT", "TAKE_PROFIT_LIMIT", "LIMIT_MAKER",
      ]).describe("Order type"),
      timeInForce: z.enum(["GTC", "IOC", "FOK"]).optional().describe("Required for LIMIT orders"),
      quantity: z.number().optional().describe("Order quantity"),
      quoteOrderQty: z.number().optional().describe("Quote quantity for MARKET orders (e.g., spend $100 worth)"),
      price: z.number().optional().describe("Required for LIMIT orders"),
      stopPrice: z.number().optional().describe("Required for STOP_LOSS, TAKE_PROFIT types"),
      newClientOrderId: z.string().optional().describe("Custom order ID"),
      newOrderRespType: z.enum(["ACK", "RESULT", "FULL"]).optional().describe("Response detail level"),
    },
    async (params) => {
      try {
        const result = await client.submitNewOrder(params as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "cancel_order",
    "Cancel an active spot order",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      orderId: z.number().optional().describe("Order ID to cancel"),
      origClientOrderId: z.string().optional().describe("Original client order ID"),
      newClientOrderId: z.string().optional().describe("New client order ID for the cancel request"),
    },
    async (params) => {
      try {
        const result = await client.cancelOrder(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "cancel_all_orders",
    "Cancel all open orders for a symbol",
    { symbol: z.string().describe("Trading pair, e.g. BTCUSDT") },
    async ({ symbol }) => {
      try {
        const result = await client.cancelAllSymbolOrders({ symbol });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "cancel_replace_order",
    "Cancel an existing order and place a new one atomically",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      side: z.enum(["BUY", "SELL"]).describe("Order side"),
      type: z.enum([
        "LIMIT", "MARKET", "STOP_LOSS", "STOP_LOSS_LIMIT",
        "TAKE_PROFIT", "TAKE_PROFIT_LIMIT", "LIMIT_MAKER",
      ]).describe("Order type"),
      cancelReplaceMode: z.enum(["STOP_ON_FAILURE", "ALLOW_FAILURE"]).describe("Cancel-replace mode"),
      cancelOrderId: z.number().optional().describe("Order ID to cancel"),
      cancelOrigClientOrderId: z.string().optional().describe("Original client order ID to cancel"),
      cancelNewClientOrderId: z.string().optional().describe("New client order ID for cancel"),
      timeInForce: z.enum(["GTC", "IOC", "FOK"]).optional().describe("Time in force"),
      quantity: z.number().optional().describe("New order quantity"),
      quoteOrderQty: z.number().optional().describe("Quote quantity for MARKET orders"),
      price: z.number().optional().describe("New order price"),
      stopPrice: z.number().optional().describe("Stop price for stop orders"),
      newClientOrderId: z.string().optional().describe("Client order ID for new order"),
    },
    async (params) => {
      try {
        const result = await client.replaceOrder(params as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "place_oco_order",
    "Place an OCO (One-Cancels-the-Other) order",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      side: z.enum(["BUY", "SELL"]).describe("Order side"),
      quantity: z.number().describe("Order quantity"),
      price: z.number().describe("Limit order price"),
      stopPrice: z.number().describe("Stop order trigger price"),
      listClientOrderId: z.string().optional().describe("Client ID for the order list"),
      limitClientOrderId: z.string().optional().describe("Client ID for the limit order"),
      stopClientOrderId: z.string().optional().describe("Client ID for the stop order"),
      stopLimitPrice: z.number().optional().describe("Stop limit price"),
      stopLimitTimeInForce: z.enum(["GTC", "IOC", "FOK"]).optional().describe("Time in force for stop limit"),
    },
    async (params) => {
      try {
        const result = await client.submitNewOCO(params as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "place_oto_order",
    "Place an OTO (One-Triggers-the-Other) order",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      workingType: z.enum(["LIMIT", "LIMIT_MAKER"]).describe("Working order type"),
      workingSide: z.enum(["BUY", "SELL"]).describe("Working order side"),
      workingPrice: z.string().describe("Working order price"),
      workingQuantity: z.string().describe("Working order quantity"),
      workingTimeInForce: z.enum(["GTC", "IOC", "FOK"]).optional().describe("Working order time in force"),
      workingClientOrderId: z.string().optional().describe("Client ID for working order"),
      pendingType: z.string().describe("Pending order type"),
      pendingSide: z.enum(["BUY", "SELL"]).describe("Pending order side"),
      pendingQuantity: z.string().describe("Pending order quantity"),
      pendingPrice: z.string().optional().describe("Pending order price"),
      pendingStopPrice: z.string().optional().describe("Pending order stop price"),
      pendingClientOrderId: z.string().optional().describe("Client ID for pending order"),
      listClientOrderId: z.string().optional().describe("Client ID for the order list"),
      newOrderRespType: z.enum(["ACK", "FULL", "RESULT"]).optional().describe("Response type"),
    },
    async (params) => {
      try {
        const result = await client.submitNewOrderListOTO(params as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "place_otoco_order",
    "Place an OTOCO (One-Triggers-a-One-Cancels-The-Other) order",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      workingType: z.enum(["LIMIT", "LIMIT_MAKER"]).describe("Working order type"),
      workingSide: z.enum(["BUY", "SELL"]).describe("Working order side"),
      workingPrice: z.string().describe("Working order price"),
      workingQuantity: z.string().describe("Working order quantity"),
      workingTimeInForce: z.enum(["GTC", "IOC", "FOK"]).optional().describe("Working order time in force"),
      workingClientOrderId: z.string().optional().describe("Client ID for working order"),
      pendingSide: z.enum(["BUY", "SELL"]).describe("Pending orders side"),
      pendingQuantity: z.string().describe("Pending orders quantity"),
      pendingAboveType: z.enum(["LIMIT_MAKER", "STOP_LOSS", "STOP_LOSS_LIMIT"]).describe("Above order type"),
      pendingAbovePrice: z.string().optional().describe("Above order price"),
      pendingAboveStopPrice: z.string().optional().describe("Above order stop price"),
      pendingAboveClientOrderId: z.string().optional().describe("Client ID for above order"),
      pendingBelowType: z.enum(["LIMIT_MAKER", "STOP_LOSS", "STOP_LOSS_LIMIT"]).describe("Below order type"),
      pendingBelowPrice: z.string().optional().describe("Below order price"),
      pendingBelowStopPrice: z.string().optional().describe("Below order stop price"),
      pendingBelowClientOrderId: z.string().optional().describe("Client ID for below order"),
      listClientOrderId: z.string().optional().describe("Client ID for the order list"),
      newOrderRespType: z.enum(["ACK", "FULL", "RESPONSE"]).optional().describe("Response type"),
    },
    async (params) => {
      try {
        const result = await client.submitNewOrderListOTOCO(params as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "margin_borrow",
    "Borrow assets on margin",
    {
      asset: z.string().describe("Asset to borrow, e.g. USDT"),
      amount: z.number().describe("Amount to borrow"),
      isIsolated: z.boolean().optional().describe("True for isolated margin"),
      symbol: z.string().describe("Trading pair, required for isolated margin"),
    },
    async ({ asset, amount, isIsolated, symbol }) => {
      try {
        const result = await client.submitMarginAccountBorrowRepay({
          asset,
          amount,
          isIsolated: isIsolated ? "TRUE" : "FALSE",
          symbol,
          type: "BORROW",
        });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "margin_repay",
    "Repay margin loan",
    {
      asset: z.string().describe("Asset to repay, e.g. USDT"),
      amount: z.number().describe("Amount to repay"),
      isIsolated: z.boolean().optional().describe("True for isolated margin"),
      symbol: z.string().describe("Trading pair, required for isolated margin"),
    },
    async ({ asset, amount, isIsolated, symbol }) => {
      try {
        const result = await client.submitMarginAccountBorrowRepay({
          asset,
          amount,
          isIsolated: isIsolated ? "TRUE" : "FALSE",
          symbol,
          type: "REPAY",
        });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "place_margin_order",
    "Place a margin trade order",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      side: z.enum(["BUY", "SELL"]).describe("Order side"),
      type: z.enum([
        "LIMIT", "MARKET", "STOP_LOSS", "STOP_LOSS_LIMIT",
        "TAKE_PROFIT", "TAKE_PROFIT_LIMIT", "LIMIT_MAKER",
      ]).describe("Order type"),
      isIsolated: z.boolean().optional().describe("True for isolated margin"),
      timeInForce: z.enum(["GTC", "IOC", "FOK"]).optional().describe("Time in force"),
      quantity: z.number().optional().describe("Order quantity"),
      quoteOrderQty: z.number().optional().describe("Quote quantity for MARKET orders"),
      price: z.number().optional().describe("Order price"),
      stopPrice: z.number().optional().describe("Stop price"),
      newClientOrderId: z.string().optional().describe("Custom order ID"),
      newOrderRespType: z.enum(["ACK", "RESULT", "FULL"]).optional().describe("Response type"),
      sideEffectType: z.enum(["NO_SIDE_EFFECT", "MARGIN_BUY", "AUTO_REPAY"]).optional().describe("Side effect type"),
    },
    async ({ isIsolated, ...rest }) => {
      try {
        const result = await client.marginAccountNewOrder({
          ...rest,
          isIsolated: isIsolated ? "TRUE" : undefined,
        } as any);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "cancel_margin_order",
    "Cancel a margin order",
    {
      symbol: z.string().describe("Trading pair, e.g. BTCUSDT"),
      orderId: z.number().optional().describe("Order ID to cancel"),
      origClientOrderId: z.string().optional().describe("Original client order ID"),
      newClientOrderId: z.string().optional().describe("New client order ID for cancel"),
    },
    async (params) => {
      try {
        const result = await client.marginAccountCancelOrder(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "cancel_all_margin_orders",
    "Cancel all open margin orders for a symbol",
    { symbol: z.string().describe("Trading pair, e.g. BTCUSDT") },
    async ({ symbol }) => {
      try {
        const result = await client.marginAccountCancelOpenOrders({ symbol });
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );

  server.tool(
    "isolated_margin_transfer",
    "Transfer assets between spot and isolated margin accounts",
    {
      asset: z.string().describe("Asset to transfer, e.g. USDT"),
      symbol: z.string().describe("Isolated margin pair, e.g. BTCUSDT"),
      transFrom: z.enum(["SPOT", "ISOLATED_MARGIN"]).describe("Transfer from account"),
      transTo: z.enum(["SPOT", "ISOLATED_MARGIN"]).describe("Transfer to account"),
      amount: z.number().describe("Amount to transfer"),
    },
    async (params) => {
      try {
        const result = await client.isolatedMarginAccountTransfer(params);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (error) {
        return formatBinanceError(error);
      }
    },
  );
}
