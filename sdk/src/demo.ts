/**
 * @module demo
 * @description Runnable demo script for the TraceRank algorithm.
 *
 * Usage:
 *   cd sdk
 *   npx ts-node src/demo.ts
 */

import { computeTraceRank, isSybilFiltered } from "./tracerank.js";
import type { PaymentEvent } from "./types.js";

// ── Sample payment events ──
// A realistic mix of high-value / low-value payers, recent / old payments,
// and at least one Sybil-suspect account.
const samplePayments: PaymentEvent[] = [
  {
    payerAddress: "0xAlice0000000000000000000000000000000001",
    usdValue: 120.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 1800, // 30 min ago
    payerSeedScore: 0.90,
  },
  {
    payerAddress: "0xBob00000000000000000000000000000000002",
    usdValue: 10.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 7200, // 2 hours ago
    payerSeedScore: 0.60,
  },
  {
    payerAddress: "0xSybil1000000000000000000000000000000003",
    usdValue: 5000.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 30, // 30 sec ago  — Sybil
    payerSeedScore: 0.005,
  },
  {
    payerAddress: "0xCharlie000000000000000000000000000004",
    usdValue: 75.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 43200, // 12 hours ago
    payerSeedScore: 0.78,
  },
  {
    payerAddress: "0xSybil2000000000000000000000000000000005",
    usdValue: 999.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 10, // 10 sec ago  — Sybil
    payerSeedScore: 0.001,
  },
];

async function main(): Promise<void> {
  const AGENT_ID = 42;

  console.log("═══════════════════════════════════════════════");
  console.log("  AgentTrust Ledger — TraceRank Demo");
  console.log("═══════════════════════════════════════════════");
  console.log();

  // ── Show all payments ──
  console.log(`Processing ${samplePayments.length} payment events for agent #${AGENT_ID}:\n`);

  for (let i = 0; i < samplePayments.length; i++) {
    const p = samplePayments[i];
    const filtered = isSybilFiltered(p);
    const ageSeconds = Math.floor(Date.now() / 1000) - p.timestampSeconds;
    const status = filtered ? "  ❌ SYBIL-FILTERED" : "  ✅ ACCEPTED";

    console.log(`  [${i + 1}] ${p.payerAddress.slice(0, 10)}...`);
    console.log(`      USD value:   $${p.usdValue.toFixed(2)}`);
    console.log(`      Seed score:  ${p.payerSeedScore}`);
    console.log(`      Age:         ${ageSeconds}s ago`);
    console.log(`     ${status}`);
    console.log();
  }

  // ── Compute TraceRank ──
  const score = await computeTraceRank(AGENT_ID, samplePayments);

  console.log("───────────────────────────────────────────────");
  console.log(`  TraceRank score for agent #${AGENT_ID}: ${score.toFixed(6)}`);
  console.log("───────────────────────────────────────────────");
  console.log();

  // ── Summary ──
  const accepted = samplePayments.filter((p) => !isSybilFiltered(p));
  const filtered = samplePayments.filter((p) => isSybilFiltered(p));

  console.log(`  Summary:`);
  console.log(`    Total events:    ${samplePayments.length}`);
  console.log(`    Accepted:        ${accepted.length}`);
  console.log(`    Sybil-filtered:  ${filtered.length}`);
  console.log(`    Final score:     ${score.toFixed(6)} / 1.000000`);
  console.log();
}

main().catch((err) => {
  console.error("Demo failed:", err);
  process.exit(1);
});
