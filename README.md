# Biergarten Cooperative

On-chain governance platform for tokenized local brewery cooperatives — modernizing the traditional German Verein with Web3 rails.

## Features

- **MASS governance tokens** — fractional stake in a cooperative (ERC20Votes)
- **Founding member NFTs** — Stammtisch, Gründer, and Meister tiers
- **On-chain voting** — proposals for beer recipes, events, and profit sharing
- **Profit distributor** — automated ETH distributions proportional to token holdings
- **Timelock** — 2-day delay on executed governance decisions

## Quick start

```bash
# Install dependencies
npm install

# Compile contracts
npm run compile

# Run tests
npm test

# Start local chain
npm run node

# Deploy (in another terminal)
npm run deploy:local

# Frontend
cd web && npm install && npm run dev
```

## Architecture

| Contract | Purpose |
|----------|---------|
| `BiergartenToken` | ERC20 governance token with membership purchase |
| `BiergartenNFT` | ERC721 founding member passes |
| `BiergartenGovernor` | OpenZeppelin Governor with proposal categories |
| `ProfitDistributor` | Snapshot-based profit sharing |
| `TimelockController` | Execution delay for approved proposals |

## License

MIT
