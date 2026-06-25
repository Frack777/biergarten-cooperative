# Biergarten Genossenschaft — Hackathon Demo

Tokenisierte Brauerei-Genossenschaft. Drei Schritte: Wallet → Mitgliedschaft → Abstimmen.

## Quick start

```bash
npm install
cd web && npm install && cd ..
npm run demo
```

Öffne http://localhost:3000

**MetaMask:** Netzwerk `localhost:8545`, Chain ID `31337`, Test-Key aus Hardhat Node Output.

## Demo flow

1. **Wallet verbinden**
2. **Mitglied werden** — 0,01 ETH → 1.000 MASS Token
3. **Antrag starten & abstimmen** — Demo-Antrag „Maibock Saisonrezept 2026"

## Stack

- `BiergartenToken` — ERC20Votes Mitgliedschaft
- `BiergartenGovernor` — OpenZeppelin Governor (ohne Timelock)
- Next.js + wagmi Frontend

```bash
npm test      # 1 Integrationstest
npm run compile
```
