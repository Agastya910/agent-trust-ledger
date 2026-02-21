/**
 * @module agentClient
 * @description x402 V2 agent client — handles the full payment-negotiation flow.
 *
 * Flow:
 *   1. Send initial GET to the server.
 *   2. If 402: parse payment-required header, sign it with the agent's wallet, retry.
 *   3. Return the task confirmation JSON on 200.
 */

import axios from "axios";
import { ethers } from "ethers";
import {
  parsePaymentRequired,
  signPayment,
  type X402PaymentSignatureHeader,
} from "./x402.js";

/**
 * Hire an agent to perform a task, handling x402 V2 payment negotiation automatically.
 *
 * This function implements the full client-side x402 flow:
 *   1. Sends an initial GET to `serverUrl/agent-task`.
 *   2. If the server responds with HTTP 402 and a `payment-required` header,
 *      the function parses the header, signs the payment with the provided wallet,
 *      and retries the request with a `payment-signature` header.
 *   3. Returns the task confirmation JSON from the 200 response.
 *
 * @param taskDescription - A human-readable description of the task (for logging).
 * @param wallet          - An ethers v6 Wallet used to sign the payment authorization.
 * @param serverUrl       - Base URL of the x402-protected server (e.g. "http://localhost:3001").
 * @returns The task confirmation object from the server.
 *
 * @throws If the server returns an unexpected status code or the payment is rejected.
 *
 * @example
 * ```ts
 * const wallet = new ethers.Wallet("0x...");
 * const result = await hireAgent("Summarize latest papers", wallet, "http://localhost:3001");
 * console.log(result); // { taskId: "...", status: "accepted", agentId: "0x...", timestamp: ... }
 * ```
 */
export async function hireAgent(
  taskDescription: string,
  wallet: ethers.Wallet,
  serverUrl: string
): Promise<Record<string, unknown>> {
  const endpoint = `${serverUrl}/agent-task`;

  console.log(`\n📡 Requesting task: "${taskDescription}"`);
  console.log(`   Endpoint: ${endpoint}`);
  console.log(`   Payer:    ${wallet.address}\n`);

  // ── Step 1: Initial request (expect 402) ──
  const initialResponse = await axios.get(endpoint, {
    validateStatus: () => true, // Don't throw on non-2xx
  });

  if (initialResponse.status === 200) {
    // Server didn't require payment (unusual but possible)
    console.log("✅ Task accepted without payment.");
    return initialResponse.data as Record<string, unknown>;
  }

  if (initialResponse.status !== 402) {
    throw new Error(
      `Unexpected response status: ${initialResponse.status}. ` +
      `Body: ${JSON.stringify(initialResponse.data)}`
    );
  }

  // ── Step 2: Parse payment-required header ──
  const paymentRequiredRaw = initialResponse.headers["payment-required"] as string | undefined;
  if (!paymentRequiredRaw) {
    throw new Error("Server returned 402 but no payment-required header.");
  }

  console.log("💳 Received 402 Payment Required");
  console.log(`   Header: ${paymentRequiredRaw}`);

  const paymentRequired = parsePaymentRequired(paymentRequiredRaw);
  console.log(`   Amount:    ${paymentRequired.amount} ${paymentRequired.asset}`);
  console.log(`   Chain:     ${paymentRequired.chainId}`);
  console.log(`   Recipient: ${paymentRequired.recipient}`);
  console.log(`   Nonce:     ${paymentRequired.nonce}`);

  // ── Step 3: Sign the payment ──
  console.log("\n🔏 Signing payment authorization...");
  const sig: X402PaymentSignatureHeader = await signPayment(paymentRequired, wallet);
  console.log(`   Signature: ${sig.signature.slice(0, 20)}...`);

  // ── Step 4: Retry with payment-signature header ──
  console.log("\n📡 Retrying with payment-signature header...");
  const paidResponse = await axios.get(endpoint, {
    headers: {
      "payment-signature": JSON.stringify(sig),
    },
    validateStatus: () => true,
  });

  if (paidResponse.status === 200) {
    console.log("✅ Task accepted!");
    return paidResponse.data as Record<string, unknown>;
  }

  if (paidResponse.status === 401) {
    throw new Error(
      `Payment rejected (401): ${JSON.stringify(paidResponse.data)}`
    );
  }

  throw new Error(
    `Unexpected response after payment: ${paidResponse.status}. ` +
    `Body: ${JSON.stringify(paidResponse.data)}`
  );
}
