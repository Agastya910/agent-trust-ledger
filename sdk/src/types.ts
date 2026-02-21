/**
 * @module types
 * @description Shared type definitions for the AgentTrust Ledger SDK.
 */

/**
 * Represents a payment event between agents, used as input to the TraceRank algorithm.
 */
export interface PaymentEvent {
  /** Ethereum address of the payer agent's owner. */
  payerAddress: string;
  /** USD-equivalent value of the payment. */
  usdValue: number;
  /** Unix timestamp (seconds) when the payment occurred. */
  timestampSeconds: number;
  /** The payer's existing seed score (0–1). Used for Sybil filtering. */
  payerSeedScore: number;
}

/**
 * Metadata describing an AI agent, stored as JSON on IPFS and referenced by the
 * on-chain AgentIdentityRegistry (ERC-8004).
 */
export interface AgentCard {
  /** Human-readable name of the agent. */
  name: string;
  /** List of capabilities the agent advertises (e.g. "text-generation", "code-review"). */
  capabilities: string[];
  /** URL of the agent's MCP-compatible endpoint. */
  mcpEndpoint: string;
  /** Ethereum wallet address of the agent's owner. */
  owner: string;
  /** Unix timestamp (seconds) when the agent was created. */
  createdAt: number;
}

/**
 * HTTP header fields an agent returns with a 402 Payment Required response,
 * describing how to pay for the service.
 */
export interface PaymentRequiredHeader {
  /** The payment amount as a decimal string (e.g. "0.01"). */
  amount: string;
  /** The asset identifier (e.g. "USDC", "ETH"). */
  asset: string;
  /** The chain ID where payment should be made (e.g. "1", "8453"). */
  chainId: string;
  /** The recipient wallet address for the payment. */
  recipient: string;
  /** A unique nonce to prevent replay attacks. */
  nonce: string;
}

/**
 * HTTP header fields a payer includes to prove payment was made,
 * accompanying the retry of a previously-402'd request.
 */
export interface PaymentSignatureHeader {
  /** The EIP-712 or personal_sign signature proving payment. */
  signature: string;
  /** The payer's wallet address. */
  payer: string;
  /** The nonce from the original PaymentRequiredHeader. */
  nonce: string;
  /** Unix timestamp (seconds) when the signature was created. */
  timestamp: number;
}
