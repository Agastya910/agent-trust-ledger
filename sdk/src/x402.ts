/**
 * @module x402
 * @description x402 V2 protocol implementation — payment-gated API access for AI agents.
 *
 * Implements the full x402 payment flow without any external @x402/* packages:
 *   1. Server returns HTTP 402 with a `payment-required` header describing the fee.
 *   2. Client parses the header, signs the payment request with their wallet.
 *   3. Client retries with a `payment-signature` header proving authorization.
 *   4. Server verifies the signature and grants access.
 *
 * All serialization uses a pipe-delimited key=value format for header transport.
 */

import { ethers } from "ethers";

// ──────────────────────────────────────────────
//  Types
// ──────────────────────────────────────────────

/**
 * Fields returned by the server in the `payment-required` HTTP header (402 response).
 */
export interface X402PaymentRequiredHeader {
  /** The payment amount as a decimal string (e.g. "0.001"). */
  amount: string;
  /** The asset identifier — always "USDC" in x402 V2. */
  asset: "USDC";
  /** The chain ID in CAIP-2 format (e.g. "eip155:84532" for Base Sepolia). */
  chainId: string;
  /** The recipient wallet address for the payment. */
  recipient: string;
  /** A unique nonce to prevent replay attacks. */
  nonce: string;
}

/**
 * Fields sent by the client in the `payment-signature` HTTP header (retry request).
 */
export interface X402PaymentSignatureHeader {
  /** The EIP-191 personal_sign signature over the serialized payment data. */
  signature: string;
  /** The payer's wallet address. */
  payer: string;
  /** The nonce from the original payment-required header. */
  nonce: string;
  /** Unix timestamp (milliseconds) when the signature was created. */
  timestamp: number;
}

// ──────────────────────────────────────────────
//  Serialization
// ──────────────────────────────────────────────

/**
 * Serialize a PaymentRequiredHeader into a pipe-delimited string for HTTP header transport.
 *
 * Format: `amount=X|asset=Y|chainId=Z|recipient=A|nonce=B`
 *
 * @param data - The payment required header to serialize.
 * @returns The pipe-delimited string representation.
 *
 * @example
 * ```ts
 * serializePaymentRequired({ amount: "0.001", asset: "USDC", chainId: "eip155:84532", recipient: "0x...", nonce: "abc" });
 * // => "amount=0.001|asset=USDC|chainId=eip155:84532|recipient=0x...|nonce=abc"
 * ```
 */
export function serializePaymentRequired(data: X402PaymentRequiredHeader): string {
  return [
    `amount=${data.amount}`,
    `asset=${data.asset}`,
    `chainId=${data.chainId}`,
    `recipient=${data.recipient}`,
    `nonce=${data.nonce}`,
  ].join("|");
}

/**
 * Parse a pipe-delimited payment-required header string back into a typed object.
 *
 * @param headerValue - The raw header value from the HTTP 402 response.
 * @returns The parsed PaymentRequiredHeader object.
 * @throws If any required field is missing from the header.
 */
export function parsePaymentRequired(headerValue: string): X402PaymentRequiredHeader {
  const parts = new Map<string, string>();

  for (const segment of headerValue.split("|")) {
    const eqIndex = segment.indexOf("=");
    if (eqIndex === -1) continue;
    const key = segment.slice(0, eqIndex);
    const value = segment.slice(eqIndex + 1);
    parts.set(key, value);
  }

  const amount = parts.get("amount");
  const asset = parts.get("asset");
  const chainId = parts.get("chainId");
  const recipient = parts.get("recipient");
  const nonce = parts.get("nonce");

  if (!amount || !asset || !chainId || !recipient || !nonce) {
    throw new Error(
      `Malformed payment-required header: missing fields. Got: ${headerValue}`
    );
  }

  return { amount, asset: asset as "USDC", chainId, recipient, nonce };
}

// ──────────────────────────────────────────────
//  Signing & Verification
// ──────────────────────────────────────────────

/**
 * Sign a payment-required header with an ethers Wallet, producing a PaymentSignatureHeader.
 *
 * The wallet signs the pipe-delimited string representation of the payment data
 * using EIP-191 `personal_sign`, which prefixes with `\x19Ethereum Signed Message:\n`.
 *
 * @param paymentRequired - The server's payment requirements to sign.
 * @param wallet          - An ethers v6 Wallet (must have a private key).
 * @returns A PaymentSignatureHeader ready to be sent as an HTTP header.
 */
export async function signPayment(
  paymentRequired: X402PaymentRequiredHeader,
  wallet: ethers.Wallet
): Promise<X402PaymentSignatureHeader> {
  const message = serializePaymentRequired(paymentRequired);
  const signature = await wallet.signMessage(message);

  return {
    signature,
    payer: wallet.address,
    nonce: paymentRequired.nonce,
    timestamp: Date.now(),
  };
}

/**
 * Verify a payment signature against an expected payment-required header.
 *
 * Recovers the signer address from the EIP-191 signature and checks that it matches
 * the claimed `sig.payer` address.
 *
 * @param sig      - The client's payment signature header.
 * @param expected - The original payment-required header the signature should cover.
 * @returns `true` if the signature is valid and the recovered address matches `sig.payer`.
 */
export function verifyPayment(
  sig: X402PaymentSignatureHeader,
  expected: X402PaymentRequiredHeader
): boolean {
  try {
    const message = serializePaymentRequired(expected);
    const recoveredAddress = ethers.verifyMessage(message, sig.signature);
    return recoveredAddress.toLowerCase() === sig.payer.toLowerCase();
  } catch {
    return false;
  }
}
