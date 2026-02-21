/**
 * @module serverDemo
 * @description End-to-end demo of the x402 V2 payment flow.
 *
 * 1. Starts the Express server programmatically.
 * 2. Creates a test wallet.
 * 3. Calls hireAgent() which handles the full 402 → sign → retry flow.
 * 4. Fetches the /payments log to confirm TraceRank ingestion.
 *
 * Usage:
 *   cd sdk
 *   node --loader ts-node/esm src/serverDemo.ts
 */

import { ethers } from "ethers";
import axios from "axios";
import { startServer } from "./server.js";
import { hireAgent } from "./agentClient.js";

// ⚠️  TEST ONLY — never use this key on mainnet or with real funds!
const TEST_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const SERVER_URL = "http://localhost:3001";

async function main(): Promise<void> {
  console.log("═══════════════════════════════════════════════════");
  console.log("  x402 V2 Payment Flow — End-to-End Demo");
  console.log("═══════════════════════════════════════════════════\n");

  // ── 1. Start server ──
  const server = await startServer(3001);

  try {
    // ── 2. Create test wallet ──
    const wallet = new ethers.Wallet(TEST_PRIVATE_KEY);
    console.log(`🔑 Test wallet: ${wallet.address}`);
    console.log("   ⚠️  This is a hardcoded test key — DO NOT use on mainnet!\n");

    // ── 3. First task: hire an agent ──
    console.log("─── Task 1 ─────────────────────────────────────");
    const result1 = await hireAgent(
      "Research latest AI papers on agent coordination",
      wallet,
      SERVER_URL
    );
    console.log("\n📋 Task confirmation:");
    console.log(JSON.stringify(result1, null, 2));

    // ── 4. Second task: hire again to demonstrate multiple payments ──
    console.log("\n─── Task 2 ─────────────────────────────────────");
    const result2 = await hireAgent(
      "Summarize ERC-8004 specification",
      wallet,
      SERVER_URL
    );
    console.log("\n📋 Task confirmation:");
    console.log(JSON.stringify(result2, null, 2));

    // ── 5. Check payment log (for TraceRank) ──
    console.log("\n─── Payment Log (TraceRank Feed) ────────────────");
    const logResponse = await axios.get(`${SERVER_URL}/payments`);
    console.log(JSON.stringify(logResponse.data, null, 2));

    console.log("\n═══════════════════════════════════════════════════");
    console.log("  ✅ Demo complete — x402 V2 flow working end-to-end!");
    console.log("═══════════════════════════════════════════════════\n");
  } finally {
    // ── Graceful shutdown ──
    server.close();
    console.log("🛑 Server stopped.");
  }
}

main().catch((err) => {
  console.error("Demo failed:", err);
  process.exit(1);
});
