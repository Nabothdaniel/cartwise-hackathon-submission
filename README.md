# Cartwise: pick the right token before you buy

Several issuers sell tokenised versions of the same stock, ETF or commodity. Say what you want and how
much, and Cartwise uses the CoinMarketCap API to say which token to buy, skipping the traps.

Built for **Build with CMC: API Hackathon Round 2**, track **Real World Assets**.

## What works today

- **Shopping list:** a token pick per asset, with an optional issuer limit and a link you can share.
- **Dashboard** (home page): the list builder, today's notable gaps, and the most-traded tokenised assets, ranked by the price gap between issuers, marked as
  unusual or built in.
- **Asset page:** every issuer's token with price and 24h volume, and the gap per $1,000.
- **API evidence:** each page shows the real request and response behind it.

## How to use it

1. **Say what you want**, for example Apple $400 and gold $300.
2. **Read the verdict** on each pick:
   - **Clear pick:** cheaper by a margin worth having.
   - **Close call:** the top tokens cost about the same, so take the one you can buy.
   - **Check first:** read the reason before spending.
3. **Tick the checks:** sold in your country, dividends, fees, token address.
4. **Buy it yourself** on the issuer's site or your exchange. Cartwise never touches your money.

The dashboard is `/`, market charts are at `/analytics`, and a short introduction is at `/landing`.

## How prices are compared

CMC returns no off-chain reference price, so tokens are compared with each other (`lib/parity.ts`):

- Wrapped, bridged, pre-IPO and derivative tokens are set aside: they are not a plain version of the asset.
- Tokens with under $10,000 of 24h volume are set aside as too thin.
- Tokens priced more than 20% away from the most-traded one are treated as a different unit
  (for example gold per gram against gold per ounce).
- A remaining gap is not always a saving: some issuers reinvest dividends into the token, and fees,
  slippage and redemption terms differ.

## Is today's gap unusual?

For the widest gaps, 14 daily prices of the two tokens give the usual gap (the median):

- **wider than usual:** well above that pair's normal range.
- **always there:** the same token has been dearer almost every day, so it is probably built in.
- **ordinary:** nothing special about today.

`npm run check` runs all of this and prints the result without the UI.

## Shopping list

Say what you want and how much (`npm run cart -- AAPL=400 GOLD=300`). For each asset it picks the
lowest-priced token that trades at least 100 times your order in a day, shows the difference from the
most-traded token, and can cap how much of the list depends on one issuer (`--spread=50`).

## CMC API endpoints used

| Endpoint | Used for |
|---|---|
| `GET /v5/real-world-assets/assets/list` | Most-traded tokenised assets |
| `GET /v5/real-world-assets/quotes/latest` | Per-issuer token price and volume |
| `GET /v3/cryptocurrency/quotes/historical` | 14 days of token prices, to judge whether a gap is normal |
| `GET /v2/cryptocurrency/info` | Each token's CMC page and issuer page |
| `GET /v5/real-world-assets/market-pairs/list` | Exchange listings (needs a paid plan) |

Responses are cached for five minutes, and asset pages reuse the scanner's data, to save credits.

## Run it

```bash
npm install
cp .env.example .env.local   # add your CMC API key
npm run dev                  # http://localhost:3000, live data
npm run record               # save responses to fixtures/ (about 2 credits)
npm run dev:saved            # develop against them, spending no credits
npm test                     # price comparison logic
```

## What the API made possible, and where it got in the way

**Made possible:** `quotes/latest` returns every issuer's token for many assets in one call, so a
60-asset comparison needs only two requests.

**Got in the way** (observed 8 December 2026):

- No underlying (off-chain) price, so a premium or discount to the real market cannot be computed.
- No unit or share multiplier per token, so gram and ounce tokens, or dividend-reinvesting tokens,
  have to be guessed at from price.
- `market-pairs/list` is documented as available on Basic, but a Basic key gets HTTP 403, error 1006.
- Different issuers' tokens can share a ticker (several are just `MSFT` or `SNDK`).
- `status.error_code` is a number on `/v1/key/info` and a string on the v5 endpoints.
