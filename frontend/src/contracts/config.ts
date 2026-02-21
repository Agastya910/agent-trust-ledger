/**
 * Contract addresses and ABIs for the AgentTrust Ledger protocol.
 * Update the placeholder addresses after deploying to Base Sepolia.
 */

// ── Deployed contract addresses (Base Sepolia) ──
export const IDENTITY_REGISTRY_ADDRESS = "0x0000000000000000000000000000000000000000";
export const REPUTATION_REGISTRY_ADDRESS = "0x0000000000000000000000000000000000000000";

// ── Chain configuration ──
export const CHAIN_ID = 84532; // Base Sepolia
export const RPC_URL = "https://sepolia.base.org";

// ── Minimal ABIs ──
export const IDENTITY_REGISTRY_ABI = [
  "function registerAgent(string memory agentCardURI) external returns (uint256 agentId)",
  "function totalAgents() external view returns (uint256)",
  "function getAgentCard(uint256 agentId) external view returns (string memory)",
  "event AgentRegistered(uint256 indexed agentId, address indexed owner, string agentCardURI)",
] as const;

export const REPUTATION_REGISTRY_ABI = [
  "function getScore(uint256 agentId) external view returns (uint256)",
  "function meetsThreshold(uint256 agentId, uint256 minScore) external view returns (bool)",
] as const;
