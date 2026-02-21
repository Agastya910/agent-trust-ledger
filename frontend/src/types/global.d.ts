/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Extend the global Window interface to include the `ethereum` provider
 * injected by MetaMask and other Web3 wallets.
 */
interface Window {
  ethereum?: any;
}
