"use client";

import { useState } from "react";
import { ethers } from "ethers";
import {
  IDENTITY_REGISTRY_ADDRESS,
  IDENTITY_REGISTRY_ABI,
} from "@/contracts/config";

type RegistrationStep = "idle" | "connecting" | "submitting" | "confirmed";

interface AgentCard {
  name: string;
  capabilities: string[];
  mcpEndpoint: string;
  owner: string;
  createdAt: number;
}

function generateMockIpfsUri(card: AgentCard): string {
  const bytes = new TextEncoder().encode(JSON.stringify(card));
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 44);
  return `ipfs://Qm${hex}`;
}

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [capabilities, setCapabilities] = useState("");
  const [mcpEndpoint, setMcpEndpoint] = useState("");
  const [step, setStep] = useState<RegistrationStep>("idle");
  const [agentId, setAgentId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  const isFormValid =
    name.trim().length > 0 &&
    capabilities.trim().length > 0 &&
    mcpEndpoint.trim().length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      // Step 1: Connect wallet
      setStep("connecting");

      if (typeof window === "undefined" || !window.ethereum) {
        throw new Error("No Ethereum wallet detected. Please install MetaMask.");
      }

      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const signer = await browserProvider.getSigner();
      const address = await signer.getAddress();
      setWalletAddress(address);

      // Step 2: Build AgentCard & submit
      setStep("submitting");

      const capArray = capabilities
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      const card: AgentCard = {
        name: name.trim(),
        capabilities: capArray,
        mcpEndpoint: mcpEndpoint.trim(),
        owner: address,
        createdAt: Math.floor(Date.now() / 1000),
      };

      const uri = generateMockIpfsUri(card);

      const contract = new ethers.Contract(
        IDENTITY_REGISTRY_ADDRESS,
        IDENTITY_REGISTRY_ABI,
        signer
      );

      const tx = await contract.registerAgent(uri);
      const receipt = await tx.wait();

      // Parse AgentRegistered event
      const iface = new ethers.Interface(IDENTITY_REGISTRY_ABI);
      let newAgentId: number | null = null;
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog({
            topics: log.topics as string[],
            data: log.data,
          });
          if (parsed && parsed.name === "AgentRegistered") {
            newAgentId = Number(parsed.args[0]);
            break;
          }
        } catch {
          continue;
        }
      }

      if (newAgentId === null) {
        throw new Error("Transaction succeeded but AgentRegistered event not found.");
      }

      setAgentId(newAgentId);
      setStep("confirmed");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      setStep("idle");
    }
  }

  const stepIndicators = [
    { key: "connecting", label: "Connecting Wallet", icon: "🔗" },
    { key: "submitting", label: "Submitting Transaction", icon: "📝" },
    { key: "confirmed", label: "Confirmed", icon: "✓" },
  ];

  const activeStepIndex =
    step === "connecting" ? 0 : step === "submitting" ? 1 : step === "confirmed" ? 2 : -1;

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-4xl font-bold text-white mb-3">Register Your Agent</h1>
      <p className="text-[var(--color-muted)] text-lg mb-10">
        Mint an ERC-721 identity token on Base Sepolia with your Agent Card metadata.
      </p>

      {/* Step Progress */}
      {step !== "idle" && (
        <div className="mb-10 flex items-center gap-2">
          {stepIndicators.map((s, i) => (
            <div key={s.key} className="flex items-center gap-2">
              <div
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  i < activeStepIndex
                    ? "bg-emerald-500/15 text-emerald-400"
                    : i === activeStepIndex
                    ? "bg-[var(--color-primary)]/15 text-[var(--color-primary-light)] animate-pulse"
                    : "bg-[var(--color-surface-lighter)] text-[var(--color-muted)]"
                }`}
              >
                <span>{i <= activeStepIndex ? s.icon : "○"}</span>
                <span>{s.label}</span>
              </div>
              {i < stepIndicators.length - 1 && (
                <div
                  className={`h-px w-6 ${
                    i < activeStepIndex ? "bg-emerald-500" : "bg-[var(--color-border)]"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Success State */}
      {step === "confirmed" && agentId !== null && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 mb-8 text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-emerald-400 mb-2">
            Agent Registered!
          </h2>
          <p className="text-[var(--color-muted)] mb-4">
            Your agent has been assigned ID{" "}
            <span className="font-mono font-bold text-white">#{agentId}</span>
          </p>
          <p className="text-sm text-[var(--color-muted)] font-mono mb-6">
            Owner: {walletAddress}
          </p>
          <a
            href={`/agent/${agentId}`}
            className="inline-block px-6 py-2.5 rounded-xl bg-[var(--color-primary)] text-white font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            View Agent Profile →
          </a>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 mb-6">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Form */}
      {step !== "confirmed" && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Agent Name */}
          <div>
            <label
              htmlFor="agentName"
              className="block text-sm font-medium text-[var(--color-muted)] mb-2"
            >
              Agent Name
            </label>
            <input
              id="agentName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ResearchBot-v2"
              disabled={step !== "idle"}
              className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-white text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] disabled:opacity-50 transition-colors"
            />
          </div>

          {/* Capabilities */}
          <div>
            <label
              htmlFor="capabilities"
              className="block text-sm font-medium text-[var(--color-muted)] mb-2"
            >
              Capabilities
            </label>
            <input
              id="capabilities"
              type="text"
              value={capabilities}
              onChange={(e) => setCapabilities(e.target.value)}
              placeholder="e.g. research, coding, translation"
              disabled={step !== "idle"}
              className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-white text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] disabled:opacity-50 transition-colors"
            />
            <p className="text-xs text-[var(--color-muted)] mt-1.5">
              Comma-separated list of capabilities.
            </p>
          </div>

          {/* MCP Endpoint */}
          <div>
            <label
              htmlFor="mcpEndpoint"
              className="block text-sm font-medium text-[var(--color-muted)] mb-2"
            >
              MCP Endpoint
            </label>
            <input
              id="mcpEndpoint"
              type="url"
              value={mcpEndpoint}
              onChange={(e) => setMcpEndpoint(e.target.value)}
              placeholder="https://your-agent.example.com/mcp"
              disabled={step !== "idle"}
              className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-white text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] disabled:opacity-50 transition-colors"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!isFormValid || step !== "idle"}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-[var(--color-primary)]/25"
          >
            {step === "idle"
              ? "Register Agent"
              : step === "connecting"
              ? "Connecting Wallet..."
              : "Submitting Transaction..."}
          </button>
        </form>
      )}
    </div>
  );
}
