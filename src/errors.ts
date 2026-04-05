const ERROR_HINTS: Record<number, string> = {
  [-1013]: "Check the LOT_SIZE filter for this symbol using get_exchange_info",
  [-1021]:
    "Server time sync issue. This is usually temporary — retry",
  [-1102]: "Check required parameters for this endpoint",
  [-2010]: "Check balance with get_account_info",
  [-2011]: "The order may have already been filled or canceled",
};

interface BinanceApiError {
  code?: number;
  message?: string;
  msg?: string;
}

export function formatBinanceError(error: unknown) {
  const apiError = error as BinanceApiError;
  const code = apiError?.code ?? -1;
  const message =
    apiError?.message ?? apiError?.msg ?? "An unknown Binance API error occurred";
  const hint =
    ERROR_HINTS[code] ??
    "See Binance API documentation for error code details";

  return {
    isError: true as const,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify({ code, message, hint }),
      },
    ],
  };
}
