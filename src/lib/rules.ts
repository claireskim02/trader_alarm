import { AlarmRule, MarketSnapshot } from "../types";

export function evaluateRules(rules: AlarmRule[], snapshot: MarketSnapshot) {
  return rules.filter((rule) => {
    if (!rule.enabled) {
      return false;
    }

    const quote = snapshot.quotes.find((item) => item.symbol === rule.symbol);
    if (!quote) {
      return false;
    }

    const move = quote.changePercent;
    const magnitude = Math.abs(move);

    if (rule.direction === "either") {
      return magnitude >= rule.thresholdPercent;
    }

    if (rule.direction === "up") {
      return move >= rule.thresholdPercent;
    }

    return move <= -rule.thresholdPercent;
  });
}
