/**
 * @module server
 * @description x402 V2 payment-protected Express API server for AI agent tasks.
 *
 * Endpoints:
 *   GET /agent-task  — Returns 402 (with payment-required header) or 200 (if paid).
 *   GET /payments    — Returns the log of all accepted payments (for TraceRank ingestion).
 *
 * Usage:
 *   Set RECIPIENT_ADDRESS env var to the wallet that should receive payments.
 *   The server starts on port 3001.
 */

import express, { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import {
  type X402PaymentRequiredHeader,
  type X402PaymentSignatureHeader,
  serializePaymentRequired,
  parsePaymentRequired,
  verifyPayment,
} from "./x402.js";

// ──────────────────────────────────────────────
//  Types
// ──────────────────────────────────────────────

/** A record of an accepted payment, stored in-memory for TraceRank ingestion. */
interface PaymentLog {
  payerAddress: string;
  amount: string;
  asset: string;
  chainId: string;
  nonce: string;
  taskId: string;
  timestamp: number;
}

// ──────────────────────────────────────────────
//  State
// ──────────────────────────────────────────────

/** In-memory log of accepted payments. */
const paymentLog: PaymentLog[] = [];

/**
 * Map of nonce → PaymentRequiredHeader.
 * We store issued payment challenges so we can verify them when the client retries.
 */
const pendingChallenges = new Map<string, X402PaymentRequiredHeader>();

// ──────────────────────────────────────────────
//  App
// ──────────────────────────────────────────────

const app = express();
app.use(express.json());

const DEFAULT_RECIPIENT = "0x0000000000000000000000000000000000000000";

/**
 * GET /agent-task
 *
 * x402 V2 flow:
 *   1. If no `payment-signature` header → respond 402 with a challenge.
 *   2. If `payment-signature` header present → verify, respond 200 or 401.
 */
app.get("/agent-task", (req: Request, res: Response): void => {
  const sigHeader = req.headers["payment-signature"] as string | undefined;

  if (!sigHeader) {
    // ── Issue a payment challenge ──
    const nonce = uuidv4();
    const recipientAddress = process.env.RECIPIENT_ADDRESS ?? DEFAULT_RECIPIENT;

    const paymentRequired: X402PaymentRequiredHeader = {
      amount: "0.001",
      asset: "USDC",
      chainId: "eip155:84532",
      recipient: recipientAddress,
      nonce,
    };

    // Store the challenge for later verification
    pendingChallenges.set(nonce, paymentRequired);

    const serialized = serializePaymentRequired(paymentRequired);

    res.status(402);
    res.setHeader("payment-required", serialized);
    res.json({
      error: "Payment required",
      instructions: "Sign the payment-required header and retry.",
    });
    return;
  }

  // ── Verify payment signature ──
  let sig: X402PaymentSignatureHeader;
  try {
    sig = JSON.parse(sigHeader) as X402PaymentSignatureHeader;
  } catch {
    res.status(400).json({ error: "Malformed payment-signature header. Expected JSON." });
    return;
  }

  // Look up the original challenge by nonce
  const challenge = pendingChallenges.get(sig.nonce);
  if (!challenge) {
    res.status(401).json({ error: "Unknown or expired nonce.", nonce: sig.nonce });
    return;
  }

  const isValid = verifyPayment(sig, challenge);
  if (!isValid) {
    res.status(401).json({
      error: "Invalid payment signature.",
      payer: sig.payer,
      nonce: sig.nonce,
    });
    return;
  }

  // ── Payment accepted — fulfill the task ──
  pendingChallenges.delete(sig.nonce); // Consume the nonce (prevent replay)

  const taskId = uuidv4();
  const timestamp = Date.now();

  // Log the payment for TraceRank
  const logEntry: PaymentLog = {
    payerAddress: sig.payer,
    amount: challenge.amount,
    asset: challenge.asset,
    chainId: challenge.chainId,
    nonce: sig.nonce,
    taskId,
    timestamp,
  };
  paymentLog.push(logEntry);

  console.log(`✅ Payment accepted from ${sig.payer} | Task ${taskId}`);

  res.json({
    taskId,
    status: "accepted",
    agentId: sig.payer,
    timestamp,
  });
});

/**
 * GET /payments
 *
 * Returns the full log of accepted payments as JSON.
 * Designed for TraceRank ingestion — the off-chain reputation oracle reads this endpoint
 * to feed payment events into the TraceRank algorithm.
 */
app.get("/payments", (_req: Request, res: Response): void => {
  res.json({
    count: paymentLog.length,
    payments: paymentLog,
  });
});

/**
 * GET /health
 *
 * Simple health check endpoint.
 */
app.get("/health", (_req: Request, res: Response): void => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// ──────────────────────────────────────────────
//  Server lifecycle
// ──────────────────────────────────────────────

const PORT = parseInt(process.env.PORT ?? "3001", 10);

/**
 * Start the Express server.
 *
 * @param port - Port to listen on (default 3001).
 * @returns A Promise that resolves with the HTTP Server instance once listening.
 */
export function startServer(port: number = PORT): Promise<ReturnType<typeof app.listen>> {
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`\n🔐 x402 Agent Server listening on http://localhost:${port}`);
      console.log(`   GET /agent-task  — payment-gated task endpoint`);
      console.log(`   GET /payments    — accepted payment log`);
      console.log(`   GET /health      — health check\n`);
      resolve(server);
    });
  });
}

// Allow direct execution: node --loader ts-node/esm src/server.ts
const isDirectRun = process.argv[1]?.includes("server.ts") &&
                    !process.argv[1]?.includes("serverDemo");
if (isDirectRun) {
  startServer();
}
