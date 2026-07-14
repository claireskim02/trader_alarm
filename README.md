# LowTide

LowTide is a cross-platform trader alarm prototype for overnight market monitoring.

The idea: traders set a normal wake-up time, then LowTide watches overnight markets and flags when a personal rule would move that wake-up earlier.

## Current Prototype

Built with Expo, React Native, and TypeScript.

- Overnight market dashboard
- Watchlist snapshot
- Rule-based wake conditions
- Wake-time adjustment preview
- Alarm settings
- Trigger history
- Optional local market-data API

## Data Sources

The app uses simulated data by default so the core alarm workflow can be tested without vendor credentials.

The optional local API currently returns:

- `BTC`: real public `BTC-USD` data from Coinbase
- `ES`, `NQ`, `RTY`: simulated placeholders

For public real-time futures alerts, the app would need a properly licensed market-data provider.

## Run

```sh
npm install
npm start
```

Run the local quote API in a second terminal:

```sh
npm run mock-api
```

To point the app at the local quote API:

```sh
EXPO_PUBLIC_MARKET_DATA_URL=http://YOUR_COMPUTER_IP:4000 npm start
```

If Expo LAN loading does not work from your phone, try:

```sh
npx expo start --tunnel
```

You can also run the app in a desktop browser:

```sh
npm run web
```

## Local Data API

The app expects:

```text
GET /quotes?symbols=ES,NQ,RTY,BTC
```

with:

```json
{
  "timestamp": "2026-07-08T12:00:00.000Z",
  "quotes": [
    {
      "symbol": "ES",
      "price": 7580,
      "priorClose": 7520,
      "changePercent": 0.8,
      "source": "simulated"
    }
  ]
}
```

## Roadmap

- Add push notifications
- Add persistent rule storage
- Add user-defined symbols and thresholds
- Add authenticated private data-source support
- Evaluate licensed futures data providers
- Test native alarm behavior on iOS and Android
