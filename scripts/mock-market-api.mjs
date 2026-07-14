import http from "node:http";

const basePrices = {
  ES: 7580,
  NQ: 27650,
  RTY: 2310,
  BTC: 111500
};

const coinbaseProducts = {
  BTC: "BTC-USD"
};

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost:4000");

  if (url.pathname !== "/quotes") {
    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  const symbols = (url.searchParams.get("symbols") ?? "ES,NQ,RTY,BTC").split(",");
  const quotes = await Promise.all(symbols.map(async (symbol) => {
    if (coinbaseProducts[symbol]) {
      return getCoinbaseQuote(symbol, coinbaseProducts[symbol]);
    }

    const priorClose = basePrices[symbol] ?? 100;
    const drift = Math.sin(Date.now() / 60000 + symbol.length) * 0.85;
    const noise = (Math.random() - 0.5) * 0.8;
    const changePercent = Number((drift + noise).toFixed(2));

    return {
      symbol,
      price: Number((priorClose * (1 + changePercent / 100)).toFixed(symbol === "BTC" ? 0 : 2)),
      priorClose,
      changePercent,
      source: "simulated"
    };
  }));

  response.writeHead(200, {
    "access-control-allow-origin": "*",
    "content-type": "application/json"
  });
  response.end(JSON.stringify({ timestamp: new Date().toISOString(), quotes }));
});

server.listen(4000, "0.0.0.0", () => {
  console.log("Market API listening on http://localhost:4000");
  console.log("BTC uses Coinbase public data. ES/NQ/RTY are simulated placeholders.");
});

async function getCoinbaseQuote(symbol, productId) {
  const statsResponse = await fetch(`https://api.exchange.coinbase.com/products/${productId}/stats`, {
    headers: {
      "accept": "application/json",
      "user-agent": "LowTide prototype"
    }
  });

  if (!statsResponse.ok) {
    throw new Error(`Coinbase request failed for ${productId}: ${statsResponse.status}`);
  }

  const stats = await statsResponse.json();
  const price = Number(stats.last);
  const priorClose = Number(stats.open);
  const changePercent = Number((((price - priorClose) / priorClose) * 100).toFixed(2));

  return {
    symbol,
    price,
    priorClose,
    changePercent,
    source: "public-real"
  };
}
