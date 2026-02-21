/**
 * Browser-compatible TraceRank algorithm.
 * Same logic as sdk/src/tracerank.ts but with no Node.js imports.
 */

export interface PaymentEvent {
  payerAddress: string;
  usdValue: number;
  timestampSeconds: number;
  payerSeedScore: number;
}

const DECAY_LAMBDA = 0.0001;
const SYBIL_THRESHOLD = 0.01;

/**
 * Compute a deterministic set of mock payment events seeded by agentId,
 * for demo / placeholder purposes.
 */
export function generateMockPayments(agentId: number): PaymentEvent[] {
  const now = Math.floor(Date.now() / 1000);
  const seed = agentId * 7 + 3;
  return [
    {
      payerAddress: `0x${(seed * 111).toString(16).padStart(40, "a")}`,
      usdValue: 20 + (seed % 180),
      timestampSeconds: now - 3600 * (1 + (seed % 5)),
      payerSeedScore: 0.4 + ((seed % 60) / 100),
    },
    {
      payerAddress: `0x${(seed * 222).toString(16).padStart(40, "b")}`,
      usdValue: 5 + (seed % 50),
      timestampSeconds: now - 86400,
      payerSeedScore: 0.7 + ((seed % 30) / 100),
    },
    {
      payerAddress: `0x${(seed * 333).toString(16).padStart(40, "c")}`,
      usdValue: 50 + (seed % 200),
      timestampSeconds: now - 600,
      payerSeedScore: 0.85,
    },
  ];
}

export function isSybilFiltered(event: PaymentEvent): boolean {
  return event.payerSeedScore < SYBIL_THRESHOLD;
}

export async function computeTraceRank(
  agentId: number,
  mockPayments?: PaymentEvent[]
): Promise<number> {
  const payments = mockPayments ?? generateMockPayments(agentId);
  const nowSeconds = Date.now() / 1000;

  let totalWeight = 0;

  for (const event of payments) {
    if (event.payerSeedScore < SYBIL_THRESHOLD) continue;

    const valueSignal = Math.log(1 + event.usdValue);
    const trustSignal = event.payerSeedScore;
    const ageDelta = nowSeconds - event.timestampSeconds;
    const recencySignal = Math.exp(-DECAY_LAMBDA * ageDelta);

    totalWeight += valueSignal * trustSignal * recencySignal;
  }

  return Math.min(totalWeight, 1.0);
}
