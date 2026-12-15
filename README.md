# Arisan Stellar 🌀

Indonesia's rotating savings circle (*arisan*) — millions of people pool money monthly and take turns receiving the pot — rebuilt transparently on Stellar. Every contribution and payout is a real Stellar transaction anyone in the circle can verify, instead of trusting one treasurer's notebook.

**Built for Stellar Hacks: Full Orbit (Dec 2026).**

## What it does
- A pool account + member accounts on Stellar testnet (auto-funded by Friendbot)
- One click: every member contributes 10 XLM to the pool (4 real payment txs, memo-tagged per round/member)
- One click: the pool pays the full pot (40 XLM) to this round's recipient; rotation advances automatically
- Live balances + full on-chain history with explorer links

## How to run
```bash
npm install
npm start
# open http://localhost:4173
```
No environment variables, no secrets, no API keys. First load creates + Friendbot-funds demo testnet accounts (stored locally in `.demo-state.json`, gitignored — testnet only, never use for real funds).

## Verify on Stellar (testnet)
- Pool account: `GBJCTVNK6QHAYCREUH5NKDPPRB7NRHI7HCIHNQ3LE7RIJNL7XTBZUV44`
- Round 3 (15 Dec 2026, in submission window) contributions: `4d6b6162047f31628d8e88cd5062894975d9c164184cd208772cb5217e4d5ad1`, `86786f68f63011e87d23f74c9a10da1e829bc7c44b948f3cb4ac4957fa341116`, `86989c0bd875d5712722dc985b2748f24042f99a8d3f192ff0b398aaa22882c0`, `962eb06f73bcce8d9689df49c11c4ebfd18949109eafbf96a501436fa7afbbd0`
- Round 3 payout (40 XLM to Citra): `999e63e3ce453ecade399adc628ee960598ef5d3910138e598b37f1ab5ffa07f`
- Round 2 payout (40 XLM to Budi, 15 Dec 2026): `24f3ef6887a3c8ef4d36aef07d5650acbc7e463825042589f844450e2bac6d0e`
- Earlier rounds: contributions `9e7fbada2f17a90b548e832cdfc662daaa863c74f8887caee49ad9c358702220`, `42aecf3492accb3b949277ad4f58322ceeb26c4f120a73aa5f753e81e465f461`, `c70c94c295aa1327efcae20d1230fe5b8039a952cc65ec33665e42a829f8f0bc`, `21afb696b317ab2732d6a1f22d69a207814a91d96a250dac96c4a7ec9ffc92aa`; payout `747110eda85e9516da7eab150a78efb37d75858d85948f6f0d074625c2cf8a55`
- Verify everything read-only: `npm test` (Horizon smoke test, no secrets)
- Explorer: https://stellar.expert/explorer/testnet

## Architecture
```
Browser UI (public/index.html, vanilla JS)
   │  GET /api/state · POST /api/contribute · POST /api/payout
   ▼
Node server (src/server.mjs, @stellar/stellar-sdk)
   │  builds + signs payment operations, memo-tagged per round/member
   ▼
Stellar Testnet via Horizon (https://horizon-testnet.stellar.org)
   ├── Pool account GBJCTVNK…UV44 — holds the pot between contribution and payout
   └── 4 member accounts (Friendbot-funded) — each contributes 10 XLM/round
   ▼
stellar.expert testnet explorer — every contribution/payout is publicly verifiable
```
Flow: members contribute 10 XLM each (4 payment txs) → pool holds 40 XLM → one payout tx sends the full pot to the round's recipient → rotation advances. `scripts/smoke.mjs` (`npm test`) re-verifies the pool account and all six in-window transactions read-only against Horizon, checking memos. No database, no API keys; demo state (testnet keys only) lives in gitignored `.demo-state.json`.

## Honest status / roadmap
Working: full contribute → payout → rotation loop on testnet with real txs.
Mocked/demo: member keys are generated server-side for the demo. Production path: Freighter wallet signing per member, Soroban escrow contract enforcing contribution deadlines + automatic payout, USDC (SEP-41) pots, invite links, and WhatsApp reminders — arisan groups already live on WhatsApp.

## Why Stellar
Sub-cent fees and ~5s finality make small monthly pots viable; anchors + USDC give IDR on/off-ramp potential for real groups.
