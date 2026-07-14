import { MarketSnapshot, WatchSymbol } from "../types";

const marketDataUrl = process.env.EXPO_PUBLIC_MARKET_DATA_URL;

const basePrices: Record<string, number> = {
  ES: 7580,
  NQ: 27650,
  RTY: 2310,
  BTC: 111500
};

export async function getMarketSnapshot(symbols: WatchSymbol[]): Promise<MarketSnapshot> {
  if (marketDataUrl) {
    try {
      return await getExternalSnapshot(symbols);
    } catch (error) {
      console.warn("External market data failed; falling back to simulated data.", error);
    }
  }

  return {
    timestamp: new Date(),
    quotes: symbols.map((item) => {
      const priorClose = basePrices[item.symbol] ?? 100;
      const drift = Math.sin(Date.now() / 60000 + item.symbol.length) * 0.85;
      const noise = (Math.random() - 0.5) * 0.8;
      const changePercent = Number((drift + noise).toFixed(2));
      const price = Number((priorClose * (1 + changePercent / 100)).toFixed(item.symbol === "BTC" ? 0 : 2));

      return {
        ...item,
        priorClose,
        price,
        changePercent
      };
    })
  };
}

async function getExternalSnapshot(symbols: WatchSymbol[]): Promise<MarketSnapshot> {
  const requestedSymbols = symbols.map((item) => item.symbol).join(",");
  const response = await fetch(`${marketDataUrl}/quotes?symbols=${requestedSymbols}`);

  if (!response.ok) {
    throw new Error(`Market data request failed with ${response.status}`);
  }

  const payload = await response.json();
  const quotes = symbols.map((item) => {
    const externalQuote = payload.quotes?.find((quote: { symbol: string }) => quote.symbol === item.symbol);

    if (!externalQuote) {
      throw new Error(`Missing quote for ${item.symbol}`);
    }

    return {
      ...item,
      source: externalQuote.source ?? "public-delayed",
      price: Number(externalQuote.price),
      priorClose: Number(externalQuote.priorClose),
      changePercent: Number(externalQuote.changePercent)
    };
  });

  return {
    timestamp: payload.timestamp ? new Date(payload.timestamp) : new Date(),
    quotes
  };
}
