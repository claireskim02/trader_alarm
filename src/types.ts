export type WatchSymbol = {
  symbol: string;
  name: string;
  source: "simulated" | "public-real" | "public-delayed" | "licensed";
};

export type MarketQuote = WatchSymbol & {
  price: number;
  priorClose: number;
  changePercent: number;
};

export type MarketSnapshot = {
  timestamp: Date;
  quotes: MarketQuote[];
};

export type AlarmRule = {
  id: string;
  symbol: string;
  direction: "up" | "down" | "either";
  thresholdPercent: number;
  action: "wake_now" | "wake_early" | "notify_only";
  wakeOffsetMinutes: number;
  enabled: boolean;
};
