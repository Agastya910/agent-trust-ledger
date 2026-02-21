/**
 * @module tracerank
 * @description TraceRank algorithm — a PageRank-inspired reputation score for AI agents.
 *
 * Each payment event contributes a weighted "vote of confidence" from one agent to another.
 * The weight incorporates:
 *   - **Value signal**: log(1 + usdValue) — diminishing returns on large payments.
 *   - **Trust signal**: payerSeedScore — payments from reputable agents count more.
 *   - **Recency signal**: exp(-λΔt) — older payments decay exponentially.
 *
 * Events from payers with payerSeedScore < 0.01 are filtered as likely Sybil accounts.
 */

import type { PaymentEvent } from "./types.js";

/** Decay constant (per-second). Higher = faster decay. */
const DECAY_LAMBDA = 0.0001;

/** Minimum payer seed score to pass the Sybil filter. */
const SYBIL_THRESHOLD = 0.01;

/**
 * Default sample payment events used when no mock data is provided.
 * Covers a range of values, recencies, and seed scores for testing.
 */
const DEFAULT_MOCK_PAYMENTS: PaymentEvent[] = [
  {
    payerAddress: "0xAlice0000000000000000000000000000000001",
    usdValue: 50.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
    payerSeedScore: 0.85,
  },
  {
    payerAddress: "0xBob00000000000000000000000000000000002",
    usdValue: 200.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 86400, // 1 day ago
    payerSeedScore: 0.92,
  },
  {
    payerAddress: "0xCharlie000000000000000000000000000003",
    usdValue: 5.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 600, // 10 min ago
    payerSeedScore: 0.45,
  },
  {
    payerAddress: "0xSybil0000000000000000000000000000000004",
    usdValue: 1000.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 60, // 1 min ago  (Sybil — will be filtered)
    payerSeedScore: 0.005,
  },
  {
    payerAddress: "0xEve00000000000000000000000000000000005",
    usdValue: 25.0,
    timestampSeconds: Math.floor(Date.now() / 1000) - 172800, // 2 days ago
    payerSeedScore: 0.70,
  },
];

/**
 * Compute the TraceRank reputation score for an agent based on inbound payment events.
 *
 * @param agentId   - The on-chain agent token ID (for context / logging).
 * @param mockPayments - Optional array of PaymentEvent objects. Falls back to hardcoded samples.
 * @returns A Promise resolving to a score in [0, 1], where 1.0 is the maximum reputation.
 *
 * @example
 * ```ts
 * const score = await computeTraceRank(1);
 * console.log(`Agent 1 TraceRank: ${score.toFixed(4)}`);
 * ```
 */
export async function computeTraceRank(
  agentId: number,
  mockPayments?: PaymentEvent[]
): Promise<number> {
  const payments = mockPayments ?? DEFAULT_MOCK_PAYMENTS;
  const nowSeconds = Date.now() / 1000;

  let totalWeight = 0;

  for (const event of payments) {
    // ── Sybil filter ──
    if (event.payerSeedScore < SYBIL_THRESHOLD) {
      continue;
    }

    // ── Weight computation ──
    const valueSignal = Math.log(1 + event.usdValue);
    const trustSignal = event.payerSeedScore;
    const ageDelta = nowSeconds - event.timestampSeconds;
    const recencySignal = Math.exp(-DECAY_LAMBDA * ageDelta);

    const weight = valueSignal * trustSignal * recencySignal;
    totalWeight += weight;
  }

  // Normalize to [0, 1] by capping at 1.0
  const score = Math.min(totalWeight, 1.0);

  return score;
}

/**
 * Check whether a payment event would be filtered by the Sybil filter.
 *
 * @param event - The payment event to check.
 * @returns `true` if the event would be **filtered out** (i.e. is suspected Sybil).
 */
export function isSybilFiltered(event: PaymentEvent): boolean {
  return event.payerSeedScore < SYBIL_THRESHOLD;
}
