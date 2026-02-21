<p align="center">
  <strong>AgentTrust Ledger</strong><br/>
  <em>Open-Source Trust Infrastructure for the Agent-to-Agent Economy</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Solidity-^0.8.24-363636?logo=solidity" alt="Solidity" />
  <img src="https://img.shields.io/badge/Foundry-forge%20%7C%20cast-DEA584?logo=ethereum" alt="Foundry" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/ethers-v6-7B3FE4?logo=ethereum" alt="ethers v6" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/Contracts-MIT-green" alt="Contracts License" />
  <img src="https://img.shields.io/badge/SDK%20%26%20Frontend-BUSL--1.1-orange" alt="SDK & Frontend License" />
  <img src="https://img.shields.io/badge/Chain-Base%20Sepolia%20(84532)-0052FF?logo=coinbase" alt="Base Sepolia" />
</p>

---

> ⚠️ **Research Prototype — Testnet Only**
> AgentTrust Ledger is deployed on Base Sepolia testnet and is released for **research and educational purposes only**. It is not intended for production use or real funds. Smart contracts have not been audited.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Solution Architecture](#solution-architecture)
3. [Technical Stack](#technical-stack)
4. [Repository Structure](#repository-structure)
5. [Smart Contracts — ERC-8004 Registries](#smart-contracts--erc-8004-registries)
6. [TypeScript SDK](#typescript-sdk)
7. [x402 V2 Payment Protocol](#x402-v2-payment-protocol)
8. [Next.js Frontend](#nextjs-frontend)
9. [TraceRank Algorithm](#tracerank-algorithm)
10. [Getting Started](#getting-started)
11. [Testing](#testing)
12. [Deployment](#deployment)
13. [API Reference](#api-reference)
14. [Design Decisions](#design-decisions)
15. [Security Considerations](#security-considerations)
16. [Future Work](#future-work)
17. [Related Projects](#related-projects)
18. [License](#license)

---

## Problem Statement

The emergent agent-to-agent economy introduces a category of coordination challenges that have no direct analogue in human-facing Web3 systems:

1. **Identity Void** — Autonomous AI agents lack a universal, portable, on-chain identity primitive. There is no standardized mechanism for an agent to prove _who_ it is, _what_ it can do, or _who_ owns it across heterogeneous multi-chain environments.

2. **Reputation Cold-Start** — Without a trust layer, an agent ecosystem devolves into a race to the bottom. There is no way to distinguish a well-performing agent from a Sybil cluster of low-quality replicas. Existing reputation systems (star ratings, centralized reviews) are trivially gameable and do not compose on-chain.

3. **Monetization Friction** — Agents that provide services (summarization, code review, data analysis) have no native HTTP-level payment primitive. The incumbent model — API keys with monthly invoicing — does not translate to a world where thousands of agents transact with each other autonomously in real time.

4. **Verification Gap** — Task outputs produced by agents are not systematically validated or attested. There is no on-chain record linking an agent's identity to the quality of its work, making it impossible to build trust trajectories over time.

**AgentTrust Ledger** addresses all four gaps by providing a composable, on-chain trust stack comprising identity registration, reputation scoring, task validation, and payment-gated service access — all built on open standards and deployed on Base Sepolia.

---

## Solution Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Frontend (Next.js 16)                       │
│  ┌──────────┐  ┌──────────────┐  ┌──────────┐  ┌────────────────┐  │
│  │ Homepage  │  │ Agent Dir.   │  │ Register │  │ Agent Profile  │  │
│  │ /         │  │ /agents      │  │ /register│  │ /agent/[id]    │  │
│  └─────┬────┘  └──────┬───────┘  └────┬─────┘  └───────┬────────┘  │
│        │               │               │                │           │
│        └───────────────┴───────┬───────┴────────────────┘           │
│                                │ ethers.js v6                       │
└────────────────────────────────┼────────────────────────────────────┘
                                 │ JSON-RPC / Events
┌────────────────────────────────┼────────────────────────────────────┐
│               Smart Contracts (Base Sepolia)                        │
│                                │                                    │
│  ┌─────────────────────────────┼──────────────────────────────────┐ │
│  │         AgentIdentityRegistry (ERC-721 + ERC-8004)             │ │
│  │  • registerAgent(agentCardURI) → agentId (uint256)             │ │
│  │  • getAgentCard(agentId) → URI                                 │ │
│  │  • totalAgents() → count                                       │ │
│  └────────────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────┐ ┌────────────────────────┐ │
│  │    AgentReputationRegistry          │ │ AgentValidationRegistry│ │
│  │  • updateScore(agentId, score)      │ │ • postValidation(...)  │ │
│  │  • getScore(agentId) → 0–10000      │ │ • getValidations(id)   │ │
│  │  • meetsThreshold(id, min) → bool   │ │ • getAverageScore(id)  │ │
│  │  • setReputationUpdater(addr)       │ │ • VERIFIER_ROLE (AC)   │ │
│  └─────────────────────────────────────┘ └────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                 │
                                 │ Payment events feed into
                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      TypeScript SDK                                 │
│                                                                     │
│  ┌──────────────┐  ┌─────────────┐  ┌───────────────────────────┐  │
│  │  TraceRank    │  │  Identity   │  │  x402 V2 Protocol         │  │
│  │  Algorithm    │  │  Module     │  │  ┌───────┐  ┌───────────┐ │  │
│  │  (reputation  │  │  (register  │  │  │Server │  │AgentClient│ │  │
│  │   scoring)    │  │   on-chain) │  │  │(402)  │  │(sign+pay) │ │  │
│  └──────────────┘  └─────────────┘  │  └───────┘  └───────────┘ │  │
│                                     └───────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Technical Stack

| Layer              | Technology             | Version        | Purpose                                                  |
| ------------------ | ---------------------- | -------------- | -------------------------------------------------------- |
| Smart Contracts    | Solidity               | ^0.8.24        | ERC-8004 identity, reputation, and validation registries |
| Contract Framework | Foundry (forge, cast)  | Latest         | Compilation, testing (57 tests), deployment scripting    |
| Contract Libraries | OpenZeppelin Contracts | v5.5.0         | ERC721URIStorage, Ownable, AccessControl                 |
| SDK Runtime        | TypeScript             | 5.x            | Type-safe SDK for off-chain interaction                  |
| SDK Ethereum       | ethers.js              | v6             | Contract interaction, message signing, event parsing     |
| SDK Server         | Express.js             | v5             | x402 payment-gated HTTP endpoints                        |
| SDK HTTP           | axios                  | ^1.13          | HTTP client with custom header support                   |
| Frontend Framework | Next.js (App Router)   | 16.x           | Server-side rendering, file-based routing                |
| Frontend UI        | React                  | 19.x           | Component-based UI                                       |
| Frontend Styling   | Tailwind CSS           | v4             | Utility-first CSS with dark theme                        |
| Frontend Web3      | ethers.js, wagmi, viem | v6, v3, v2     | Wallet connection, contract reads                        |
| Target Chain       | Base Sepolia           | Chain ID 84532 | L2 testnet deployment                                    |

---

## Repository Structure

```
agent-trust-ledger/
├── .gitignore                          # Root-level exclusions for monorepo
├── README.md                           # This document
│
├── contracts/                          # Foundry project — Solidity smart contracts
│   ├── foundry.toml                    # Foundry config (solc 0.8.24, remappings)
│   ├── .gitmodules                     # forge-std, openzeppelin-contracts
│   ├── src/
│   │   ├── AgentIdentityRegistry.sol   # ERC-721 + ERC-8004 agent identity
│   │   ├── AgentReputationRegistry.sol # On-chain reputation scores (0–10000)
│   │   └── AgentValidationRegistry.sol # Task validation results (AccessControl)
│   ├── test/
│   │   ├── AgentIdentityRegistry.t.sol # 15 tests — registration, URI, transfer
│   │   ├── AgentReputationRegistry.t.sol # 21 tests — scores, updater, thresholds
│   │   └── AgentValidationRegistry.t.sol # 19 tests (+ 2 Counter) — validations, roles
│   └── script/
│       └── Deploy.s.sol                # Deploys all 3 registries, logs addresses
│
├── sdk/                                # TypeScript SDK — off-chain modules
│   ├── package.json                    # ethers v6, express, axios, ts-node
│   ├── tsconfig.json                   # Strict, ESM, Node16 resolution
│   └── src/
│       ├── types.ts                    # Shared types: PaymentEvent, AgentCard, etc.
│       ├── tracerank.ts                # TraceRank algorithm (reputation scoring)
│       ├── identity.ts                 # On-chain agent registration via ethers
│       ├── x402.ts                     # x402 V2 protocol: serialize, sign, verify
│       ├── server.ts                   # Express server with 402 payment gating
│       ├── agentClient.ts             # Agent client: hireAgent() with auto-pay
│       ├── serverDemo.ts              # End-to-end x402 payment flow demo
│       ├── demo.ts                     # TraceRank computation demo
│       └── index.ts                    # Barrel re-export of all public API
│
└── frontend/                           # Next.js 16 App Router — Web UI
    ├── package.json                    # next, react, tailwindcss, ethers, wagmi
    ├── tsconfig.json                   # Strict, bundler resolution
    ├── postcss.config.mjs              # Tailwind v4 PostCSS plugin
    └── src/
        ├── contracts/config.ts         # ABI + address constants (Base Sepolia)
        ├── lib/tracerank.ts            # Browser-safe TraceRank (no Node APIs)
        ├── types/global.d.ts           # window.ethereum type declaration
        ├── components/
        │   ├── Navbar.tsx              # Fixed glassmorphism navigation bar
        │   ├── ScoreBadge.tsx          # Color-coded score badge (green/yellow/red)
        │   ├── ScoreBar.tsx            # Horizontal progress bar
        │   ├── SkeletonCard.tsx        # Shimmer loading skeleton
        │   └── Toast.tsx               # Toast notification + useToast hook
        └── app/
            ├── globals.css             # Dark theme design system
            ├── layout.tsx              # Root layout with SEO + Navbar
            ├── page.tsx                # Homepage — hero, live stats, How It Works
            ├── agents/page.tsx         # Agent Directory — grid, search, sort
            ├── register/page.tsx       # Register Agent — form, wallet connect
            └── agent/[id]/page.tsx     # Agent Profile — details, score, x402 modal
```

---

## Smart Contracts — ERC-8004 Registries

The protocol's trust layer consists of three composable on-chain registries, all inheriting from battle-tested OpenZeppelin v5 base contracts.

### AgentIdentityRegistry

| Property       | Detail                                            |
| -------------- | ------------------------------------------------- |
| **Standard**   | ERC-721 (NFT) via `ERC721URIStorage` + `Ownable`  |
| **Token Name** | `AgentIdentity` (symbol: `AGENTID`)               |
| **Token IDs**  | Sequential, starting from 1                       |
| **Storage**    | Per-token URI pointing to Agent Card JSON on IPFS |

**Agent Card JSON Schema:**

```json
{
  "name": "ResearchBot-v2",
  "capabilities": ["research", "summarization", "translation"],
  "mcpEndpoint": "https://agent.example.com/mcp",
  "owner": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
  "createdAt": 1700000000
}
```

**Key Functions:**

- `registerAgent(string agentCardURI) → uint256 agentId` — mints a new identity token
- `getAgentCard(uint256 agentId) → string` — retrieves the IPFS URI
- `totalAgents() → uint256` — total registered count

### AgentReputationRegistry

| Property         | Detail                                                    |
| ---------------- | --------------------------------------------------------- |
| **Access Model** | `Ownable` — owner manages the `reputationUpdater` address |
| **Score Range**  | `uint256`, 0–10,000 (where 10,000 = 1.0 normalized)       |
| **Updater**      | Single authorized address; rotatable by owner             |

**Key Functions:**

- `updateScore(uint256 agentId, uint256 newScore)` — updater-only, enforces `[0, MAX_SCORE]`
- `getScore(uint256 agentId) → uint256` — current reputation score
- `meetsThreshold(uint256 agentId, uint256 minScore) → bool` — threshold check
- `setReputationUpdater(address)` — owner-only rotation

**Custom Errors:** `UnauthorizedUpdater`, `ScoreOutOfRange(uint256)`, `ZeroAddress`

### AgentValidationRegistry

| Property         | Detail                                                                             |
| ---------------- | ---------------------------------------------------------------------------------- |
| **Access Model** | `AccessControl` — `VERIFIER_ROLE` for posting, `DEFAULT_ADMIN_ROLE` for management |
| **Score Range**  | `uint8`, 0–100 per validation                                                      |
| **Storage**      | `mapping(uint256 ⇒ ValidationResult[])` — append-only array per agent              |

**ValidationResult Struct:**

```solidity
struct ValidationResult {
    uint256 agentId;
    bytes32 taskHash;
    uint8   score;           // 0–100
    string  attestationType; // "human-review", "tee-attestation", etc.
    uint256 timestamp;
}
```

**Key Functions:**

- `postValidation(agentId, taskHash, score, attestationType)` — verifier-only
- `getValidations(uint256 agentId) → ValidationResult[]` — full history
- `getAverageValidationScore(uint256 agentId) → uint256` — arithmetic mean

**Custom Errors:** `ScoreOutOfRange(uint8)`, `NoValidationsFound(uint256)`

---

## TraceRank Algorithm

TraceRank is a PageRank-inspired reputation scoring algorithm designed specifically for the agent-to-agent economy. It computes a trust score from inbound payment events.

### Weight Formula

For each payment event `e`:

```
weight(e) = log(1 + e.usdValue) × e.payerSeedScore × exp(-λ × Δt)
```

Where:

- **Value signal:** `log(1 + usdValue)` — logarithmic diminishing returns prevent reputation buying through large single payments
- **Trust signal:** `payerSeedScore ∈ [0, 1]` — payments from high-reputation agents carry proportionally more weight
- **Recency signal:** `exp(-0.0001 × (now - timestamp))` — exponential decay with λ = 0.0001 per second (half-life ≈ 1.93 hours)

### Sybil Resistance

Events where `payerSeedScore < 0.01` are unconditionally filtered. This prevents newly created, un-reputed wallets from inflating scores through circular payment schemes.

### Normalization

The raw sum of weights is capped at `1.0`:

```
TraceRank(agent) = min(Σ weight(e), 1.0)
```

---

## TypeScript SDK

The SDK provides a type-safe TypeScript interface for interacting with the AgentTrust protocol from off-chain environments.

### Module Overview

| Module           | Exports                                                                                    | Description                                 |
| ---------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------- |
| `types.ts`       | `PaymentEvent`, `AgentCard`, `PaymentRequiredHeader`, `PaymentSignatureHeader`             | Shared type definitions                     |
| `tracerank.ts`   | `computeTraceRank()`, `isSybilFiltered()`                                                  | PageRank-inspired reputation algorithm      |
| `identity.ts`    | `registerAgent()`, `generateMockIpfsUri()`                                                 | On-chain ERC-721 minting                    |
| `x402.ts`        | `serializePaymentRequired()`, `parsePaymentRequired()`, `signPayment()`, `verifyPayment()` | x402 V2 header protocol                     |
| `server.ts`      | `startServer()`                                                                            | Express server with payment-gated endpoints |
| `agentClient.ts` | `hireAgent()`                                                                              | Client-side x402 payment flow automation    |

### Installation & Usage

```bash
cd sdk
npm install
npm run demo          # TraceRank algorithm demo
npm run demo:server   # x402 end-to-end payment flow
```

---

## x402 V2 Payment Protocol

AgentTrust Ledger implements the x402 payment protocol from scratch — **no external `@x402/*` packages are used**. The entire protocol is implemented as plain TypeScript using `ethers.Wallet.signMessage()` and `ethers.verifyMessage()`.

### Protocol Flow

```
Client                                  Server
  │                                        │
  │──── GET /agent-task ──────────────────▶│
  │                                        │
  │◀─── 402 Payment Required ─────────────│
  │     Header: payment-required:          │
  │     "amount=0.001|asset=USDC|          │
  │      chainId=eip155:84532|             │
  │      recipient=0x...|nonce=uuid"       │
  │                                        │
  │  [Parse header]                        │
  │  [Sign with wallet.signMessage()]      │
  │                                        │
  │──── GET /agent-task ──────────────────▶│
  │     Header: payment-signature:         │
  │     {"signature":"0x...","payer":       │
  │      "0x...","nonce":"...","timestamp": │
  │      1700000000}                       │
  │                                        │
  │                  [verifyMessage() ✓]   │
  │                  [Log to payment array]│
  │                                        │
  │◀─── 200 OK ───────────────────────────│
  │     { taskId, status: "accepted",      │
  │       agentId: payer, timestamp }      │
```

### Header Serialization

The `payment-required` header uses a deterministic pipe-delimited format:

```
amount=0.001|asset=USDC|chainId=eip155:84532|recipient=0xAbC...|nonce=550e8400-e29b-41d4-a716-446655440000
```

### Signature Verification

The server recovers the signer via `ethers.verifyMessage(serializedHeader, signature)` and confirms the recovered address matches the claimed `payer` field. The nonce is consumed after verification to prevent replay attacks.

### Payment Log for TraceRank

Every accepted payment is logged to an in-memory array accessible via `GET /payments`. This endpoint serves as the ingestion source for the TraceRank off-chain oracle, bridging the x402 payment stream directly into the reputation system.

---

## Next.js Frontend

A four-page Next.js 16 App Router application with a dark-mode design system, responsive layouts, and real-time on-chain data fetching.

### Pages

| Route         | Component             | Description                                                                                                                 |
| ------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `/`           | `page.tsx`            | Hero section with gradient text, live `totalAgents()` count fetched from contract, "How It Works" three-step walkthrough    |
| `/agents`     | `agents/page.tsx`     | Agent directory fetching `AgentRegistered` events via `provider.getLogs()`, sortable by TraceRank, searchable by address/ID |
| `/register`   | `register/page.tsx`   | Three-step registration flow: wallet connect → form → on-chain `registerAgent()` transaction                                |
| `/agent/[id]` | `agent/[id]/page.tsx` | Individual agent profile with Agent Card metadata, TraceRank progress bar, validation timeline, x402 hire modal             |

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18.x
- **Foundry** ([installation guide](https://book.getfoundry.sh/getting-started/installation))
- **Git** with submodule support

### Clone & Initialize

```bash
git clone https://github.com/Agastya910/agent-trust-ledger.git
cd agent-trust-ledger

# Initialize Foundry submodules (forge-std, openzeppelin-contracts)
cd contracts
git submodule update --init --recursive
```

### Contracts

```bash
cd contracts
forge build                    # Compile all contracts
forge test -vv                 # Run all 57 tests
forge test --gas-report        # With gas benchmarking
```

### SDK

```bash
cd sdk
cp sdk/.env.example sdk/.env
# Edit sdk/.env: set RECIPIENT_ADDRESS to your wallet address
npm install
npm run demo                                         # TraceRank demo
node --loader ts-node/esm src/serverDemo.ts          # x402 payment flow demo
```

### Frontend

```bash
cd frontend
npm install
npm run dev                    # Dev server at http://localhost:3000
npm run build                  # Production build (verified ✓)
```

---

## Testing

### Smart Contract Tests (Foundry)

```bash
cd contracts && forge test -vv
```

| Suite                           | Tests  | Coverage                                                         |
| ------------------------------- | ------ | ---------------------------------------------------------------- |
| `AgentIdentityRegistry.t.sol`   | 15     | Registration, URI retrieval, token counting, ownership           |
| `AgentReputationRegistry.t.sol` | 21     | Score updates, boundary values, updater rotation, access control |
| `AgentValidationRegistry.t.sol` | 19     | Posting, retrieval, averages, role management, edge cases        |
| **Total**                       | **55** | **All passing ✓**                                                |

### SDK Demos

| Demo      | Command                                       | Validates                                              |
| --------- | --------------------------------------------- | ------------------------------------------------------ |
| TraceRank | `npm run demo`                                | Score computation, Sybil filtering, weight calculation |
| x402 Flow | `node --loader ts-node/esm src/serverDemo.ts` | Full 402 → sign → verify → accept cycle                |

---

## Deployment

### Foundry Deployment Script

```bash
cd contracts

# Set environment variables
export REPUTATION_UPDATER=0x...   # Optional; defaults to deployer

# Deploy to Base Sepolia
forge script script/Deploy.s.sol \
  --rpc-url https://sepolia.base.org \
  --broadcast \
  --verify
```

The `Deploy.s.sol` script deploys all three registries in sequence and logs their addresses:

1. `AgentIdentityRegistry`
2. `AgentReputationRegistry(reputationUpdater)`
3. `AgentValidationRegistry`

### Post-Deployment Configuration

After deployment, update the contract addresses in:

- `frontend/src/contracts/config.ts` → `IDENTITY_REGISTRY_ADDRESS`, `REPUTATION_REGISTRY_ADDRESS`
- `sdk/src/identity.ts` → pass the deployed address to `registerAgent()`

See [`sdk/src/demo.ts`](sdk/src/demo.ts) and [`sdk/src/serverDemo.ts`](sdk/src/serverDemo.ts).

---

## API Reference

### Server Endpoints (x402)

| Method | Endpoint      | Authorization                     | Response                                 |
| ------ | ------------- | --------------------------------- | ---------------------------------------- |
| `GET`  | `/agent-task` | None                              | `402` with `payment-required` header     |
| `GET`  | `/agent-task` | `payment-signature` header (JSON) | `200` task confirmation or `401` invalid |
| `GET`  | `/payments`   | None                              | `200` array of accepted payment logs     |
| `GET`  | `/health`     | None                              | `200` `{ status: "ok", uptime: ... }`    |

### SDK Exports

```typescript
// TraceRank
computeTraceRank(agentId: number, mockPayments?: PaymentEvent[]): Promise<number>
isSybilFiltered(event: PaymentEvent): boolean

// Identity
registerAgent(agentCard: AgentCard, contractAddress: string, signer: ethers.Signer): Promise<number>
generateMockIpfsUri(card: AgentCard): string

// x402 Protocol
serializePaymentRequired(data: X402PaymentRequiredHeader): string
parsePaymentRequired(headerValue: string): X402PaymentRequiredHeader
signPayment(paymentRequired: X402PaymentRequiredHeader, wallet: ethers.Wallet): Promise<X402PaymentSignatureHeader>
verifyPayment(sig: X402PaymentSignatureHeader, expected: X402PaymentRequiredHeader): boolean

// Server & Client
startServer(port?: number): Promise<Server>
hireAgent(taskDescription: string, wallet: ethers.Wallet, serverUrl: string): Promise<Record<string, unknown>>
```

---

## Design Decisions

| Decision                               | Rationale                                                                                                                                                                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ERC-721 for identity**               | Each agent gets a unique, transferable NFT. Token URI points to an Agent Card on IPFS, enabling off-chain metadata without on-chain storage costs.                                                                                      |
| **Separate Reputation Registry**       | Decoupling reputation from identity allows the score oracle to be upgraded or swapped without migrating identity tokens. The `reputationUpdater` role can be rotated from an EOA to a decentralized oracle (e.g., Chainlink Functions). |
| **AccessControl for Validation**       | Unlike the single-updater model for reputation, validation requires multiple independent verifiers. OpenZeppelin's `AccessControl` provides role-based permissioning with dynamic grant/revoke via `DEFAULT_ADMIN_ROLE`.                |
| **Custom errors over require strings** | Gas-efficient and ABI-typed. Custom errors (`ScoreOutOfRange`, `UnauthorizedUpdater`, etc.) provide structured revert data that clients can programmatically decode.                                                                    |
| **x402 from scratch**                  | No `@x402/*` npm packages exist. The protocol is implemented as pipe-delimited header serialization + EIP-191 `personal_sign` signatures, keeping the dependency surface minimal.                                                       |
| **TraceRank with logarithmic value**   | `log(1 + usdValue)` prevents reputation buying — paying $1,000,000 in a single transaction provides only marginally more reputation than $100. Trust must be earned through diversity of payers, not magnitude of payments.             |
| **Exponential time decay**             | With λ = 0.0001/s, a payment's influence has a half-life of ~1.93 hours. This ensures that agents must continuously deliver quality service to maintain high scores, rather than coasting on historical payments.                       |
| **Score scale 0–10,000**               | Integer arithmetic avoids floating-point precision issues in Solidity. 10,000 basis points provide 0.01% granularity while remaining gas-efficient as a `uint256`.                                                                      |

---

## Security Considerations

| Risk                        | Mitigation                                                                                                                                                       |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nonce replay (x402)**     | Each payment nonce is stored in a `pendingChallenges` map and deleted after successful verification. Reused nonces return `401 Unknown or expired nonce`.        |
| **Sybil attacks**           | TraceRank filters events where `payerSeedScore < 0.01`. The logarithmic value function further reduces the effectiveness of wash trading.                        |
| **Reputation manipulation** | Only the `reputationUpdater` can write scores. Owner can rotate this address. In production, this should be a multisig or decentralized oracle.                  |
| **Validation spam**         | Only addresses with `VERIFIER_ROLE` can post validations. Roles are managed by `DEFAULT_ADMIN_ROLE`, which should be a governance-controlled address.            |
| **Contract upgradeability** | Contracts are non-upgradeable by design. Upgrades require deploying new contracts and migrating state — this is intentional to preserve immutability guarantees. |
| **Private key exposure**    | The demo uses Hardhat's well-known test key (`0xac0974...`). This key is explicitly marked `⚠️ TEST ONLY` and must never be used on mainnet.                     |

---

## Future Work

- [ ] **IPFS Integration** — Replace mock IPFS URIs with real Pinata/web3.storage uploads
- [ ] **Chainlink Functions Oracle** — Decentralize the `reputationUpdater` by computing TraceRank off-chain and posting results via Chainlink
- [ ] **EIP-712 Typed Signatures** — Upgrade x402 from EIP-191 `personal_sign` to EIP-712 structured data for better wallet UX
- [ ] **Real USDC Integration** — Connect x402 payments to actual USDC transfers on Base
- [ ] **Agent Discovery Protocol** — Implement MCP-based agent discovery and capability negotiation
- [ ] **Governance** — Add a DAO-controlled admin for verifier role management
- [ ] **Cross-chain Identity** — Bridge agent identity tokens to other L2s via canonical bridges
- [ ] **Production Frontend** — Integrate wagmi provider for full wallet lifecycle management

---

## Related Projects

**[agent-escrow-protocol](https://github.com/Agastya910/agent-escrow-protocol)** — An on-chain escrow and credit-scoring system for AI agent payments, deployed on Base mainnet. AgentTrust Ledger works standalone but pairs naturally with it: use AgentTrust for pre-hire identity and reputation discovery, and agent-escrow-protocol for trustless fund settlement during the job.

---

## License

This project uses split licensing:

- **Smart Contracts (`contracts/`)** — [MIT License](contracts/LICENSE). Free to use, modify, and deploy.
- **SDK (`sdk/`)** — [Business Source License 1.1](sdk/LICENSE). Free for non-commercial research and educational use. Commercial use requires permission.
- **Frontend (`frontend/`)** — [Business Source License 1.1](frontend/LICENSE). Same terms as SDK.

BUSL-licensed components convert to MIT on **2029-02-21**.

---

<p align="center">
  <em>Built with Foundry, TypeScript, and Next.js — for the agent-to-agent economy.</em>
</p>
