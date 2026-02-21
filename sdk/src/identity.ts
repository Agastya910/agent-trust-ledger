/**
 * @module identity
 * @description On-chain agent identity registration via the AgentIdentityRegistry contract.
 */

import { ethers } from "ethers";
import type { AgentCard } from "./types.js";

/**
 * Minimal ABI for interacting with the AgentIdentityRegistry contract.
 * Only includes the `registerAgent` function and `AgentRegistered` event.
 */
const IDENTITY_REGISTRY_ABI = [
  "function registerAgent(string memory agentCardURI) external returns (uint256 agentId)",
  "event AgentRegistered(uint256 indexed agentId, address indexed owner, string agentCardURI)",
];

/**
 * Generate a deterministic mock IPFS URI from an AgentCard.
 *
 * In production this would upload the JSON to IPFS and return the real CID.
 * For development/testing we derive a hex-based pseudo-CID from the card content.
 *
 * @param card - The AgentCard to generate a URI for.
 * @returns A string of the form `ipfs://Qm<hex>`.
 */
export function generateMockIpfsUri(card: AgentCard): string {
  const jsonBytes = Buffer.from(JSON.stringify(card));
  const hexSlice = jsonBytes.toString("hex").slice(0, 44);
  return `ipfs://Qm${hexSlice}`;
}

/**
 * Register an AI agent on-chain by minting an ERC-721 identity token.
 *
 * 1. Serializes the AgentCard to JSON.
 * 2. Generates a mock IPFS URI from the serialized content.
 * 3. Sends a transaction to `AgentIdentityRegistry.registerAgent(uri)`.
 * 4. Parses the `AgentRegistered` event from the receipt to extract the new `agentId`.
 *
 * @param agentCard       - Metadata describing the agent.
 * @param contractAddress - Deployed address of the AgentIdentityRegistry contract.
 * @param signer          - An ethers v6 Signer to send the transaction from.
 * @returns The newly minted agent's on-chain token ID.
 *
 * @throws If the transaction fails or the AgentRegistered event is not found in the receipt.
 *
 * @example
 * ```ts
 * const agentId = await registerAgent(
 *   { name: "MyAgent", capabilities: ["chat"], mcpEndpoint: "https://...", owner: "0x...", createdAt: 1700000000 },
 *   "0xDeployedContractAddress",
 *   signer
 * );
 * console.log(`Registered agent #${agentId}`);
 * ```
 */
export async function registerAgent(
  agentCard: AgentCard,
  contractAddress: string,
  signer: ethers.Signer
): Promise<number> {
  // 1. Generate the mock IPFS URI
  const agentCardURI = generateMockIpfsUri(agentCard);

  // 2. Create contract instance
  const contract = new ethers.Contract(
    contractAddress,
    IDENTITY_REGISTRY_ABI,
    signer
  );

  // 3. Send the registration transaction
  const tx = await contract.registerAgent(agentCardURI);
  const receipt = await tx.wait();

  if (!receipt) {
    throw new Error("Transaction receipt is null — tx may not have been mined.");
  }

  // 4. Parse the AgentRegistered event from the receipt logs
  const iface = new ethers.Interface(IDENTITY_REGISTRY_ABI);
  for (const log of receipt.logs) {
    try {
      const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
      if (parsed && parsed.name === "AgentRegistered") {
        const agentId = parsed.args[0]; // uint256 agentId (BigInt in ethers v6)
        return Number(agentId);
      }
    } catch {
      // Not our event — skip
      continue;
    }
  }

  throw new Error(
    "AgentRegistered event not found in transaction receipt. " +
    `TX hash: ${receipt.hash}`
  );
}
