/**
 * @module sdk
 * @description AgentTrust Ledger SDK — public API surface.
 *
 * Re-exports all types and functions needed by consumers of the SDK.
 */

// ── Types ──
export type {
  PaymentEvent,
  AgentCard,
  PaymentRequiredHeader,
  PaymentSignatureHeader,
} from "./types.js";

// ── TraceRank ──
export { computeTraceRank, isSybilFiltered } from "./tracerank.js";

// ── Identity ──
export { registerAgent, generateMockIpfsUri } from "./identity.js";

// ── x402 V2 Protocol ──
export type {
  X402PaymentRequiredHeader,
  X402PaymentSignatureHeader,
} from "./x402.js";
export {
  serializePaymentRequired,
  parsePaymentRequired,
  signPayment,
  verifyPayment,
} from "./x402.js";

// ── x402 Server & Client ──
export { startServer } from "./server.js";
export { hireAgent } from "./agentClient.js";
