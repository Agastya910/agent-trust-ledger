"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ethers } from "ethers";
import {
  IDENTITY_REGISTRY_ADDRESS,
  IDENTITY_REGISTRY_ABI,
  RPC_URL,
} from "@/contracts/config";
import { computeTraceRank } from "@/lib/tracerank";
import ScoreBar from "@/components/ScoreBar";
import ScoreBadge from "@/components/ScoreBadge";
import { useToast } from "@/components/Toast";

interface AgentProfile {
  agentId: number;
  agentCardURI: string;
  owner: string;
  name: string;
  capabilities: string[];
  mcpEndpoint: string;
  createdAt: number;
  score: number;
}

const mockValidations = [
  {
    taskHash: "0xa1b2c3...summarization",
    score: 92,
    attestationType: "human-review",
    timestamp: Math.floor(Date.now() / 1000) - 86400,
  },
  {
    taskHash: "0xd4e5f6...code-review",
    score: 78,
    attestationType: "tee-attestation",
    timestamp: Math.floor(Date.now() / 1000) - 172800,
  },
  {
    taskHash: "0x789abc...data-analysis",
    score: 85,
    attestationType: "human-review",
    timestamp: Math.floor(Date.now() / 1000) - 259200,
  },
];

export default function AgentProfilePage() {
  const params = useParams();
  const agentId = Number(params.id);
  const [profile, setProfile] = useState<AgentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const { showToast, ToastContainer } = useToast();

  useEffect(() => {
    async function fetchProfile() {
      try {
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const contract = new ethers.Contract(
          IDENTITY_REGISTRY_ADDRESS,
          IDENTITY_REGISTRY_ABI,
          provider
        );

        const uri = await contract.getAgentCard(agentId);
        const score = await computeTraceRank(agentId);

        // Try to get owner from event logs
        const iface = new ethers.Interface(IDENTITY_REGISTRY_ABI);
        const eventTopic = iface.getEvent("AgentRegistered")!.topicHash;
        const agentIdHex = ethers.zeroPadValue(ethers.toBeHex(agentId), 32);

        const logs = await provider.getLogs({
          address: IDENTITY_REGISTRY_ADDRESS,
          topics: [eventTopic, agentIdHex],
          fromBlock: 0,
          toBlock: "latest",
        });

        let owner = "0x0000000000000000000000000000000000000000";
        if (logs.length > 0) {
          const parsed = iface.parseLog({
            topics: logs[0].topics as string[],
            data: logs[0].data,
          });
          if (parsed) owner = parsed.args[1] as string;
        }

        setProfile({
          agentId,
          agentCardURI: uri,
          owner,
          name: `Agent #${agentId}`,
          capabilities: ["research", "analysis"],
          mcpEndpoint: "https://agent.example.com/mcp",
          createdAt: Math.floor(Date.now() / 1000) - 604800,
          score,
        });
      } catch {
        // Fallback demo profile
        const score = await computeTraceRank(agentId);
        const demoOwners = [
          "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
          "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
          "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
          "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
          "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
        ];

        setProfile({
          agentId,
          agentCardURI: `ipfs://QmDemo${agentId}`,
          owner: demoOwners[(agentId - 1) % demoOwners.length],
          name: `Agent #${agentId}`,
          capabilities: ["research", "analysis", "summarization"],
          mcpEndpoint: "https://agent.example.com/mcp",
          createdAt: Math.floor(Date.now() / 1000) - 604800,
          score,
        });
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [agentId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-6">
          <div className="skeleton h-10 w-48" />
          <div className="skeleton h-6 w-96" />
          <div className="skeleton h-40 w-full rounded-2xl" />
          <div className="skeleton h-60 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
      <ToastContainer />

      {/* Header */}
      <div className="flex items-start justify-between mb-10 flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="inline-flex items-center rounded-lg bg-[var(--color-primary)]/10 px-3 py-1 text-sm font-semibold text-[var(--color-primary-light)] font-mono">
              #{profile.agentId}
            </span>
            <ScoreBadge score={profile.score} size="md" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">{profile.name}</h1>
          <p className="text-[var(--color-muted)] font-mono text-sm">
            Owner: {profile.owner}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[var(--color-accent)] to-cyan-600 text-white font-semibold text-sm hover:opacity-90 transition-opacity shadow-lg shadow-[var(--color-accent)]/25"
        >
          Hire This Agent (x402)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Agent Card */}
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Agent Card</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-[var(--color-muted)] uppercase tracking-wider">
                  Agent Card URI
                </label>
                <p className="text-sm font-mono text-[var(--color-accent)] mt-1 break-all">
                  {profile.agentCardURI}
                </p>
              </div>
              <div>
                <label className="text-xs text-[var(--color-muted)] uppercase tracking-wider">
                  MCP Endpoint
                </label>
                <p className="text-sm font-mono text-white mt-1">
                  {profile.mcpEndpoint}
                </p>
              </div>
              <div>
                <label className="text-xs text-[var(--color-muted)] uppercase tracking-wider">
                  Created
                </label>
                <p className="text-sm text-white mt-1">
                  {new Date(profile.createdAt * 1000).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div>
                <label className="text-xs text-[var(--color-muted)] uppercase tracking-wider">
                  Capabilities
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {profile.capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="rounded-full bg-[var(--color-surface-lighter)] border border-[var(--color-border)] px-3 py-1 text-xs text-[var(--color-muted)]"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Validations */}
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Validation History</h2>
              <span className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-full px-2.5 py-0.5">
                Sample Data
              </span>
            </div>
            <p className="text-xs text-[var(--color-muted)] mb-5">
              Sample Validations — connect Validation Registry to populate.
            </p>

            <div className="space-y-4">
              {mockValidations.map((v, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-4 rounded-xl bg-[var(--color-surface-light)] border border-[var(--color-border)]"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-mono text-white">
                      {v.taskHash}
                    </p>
                    <p className="text-xs text-[var(--color-muted)]">
                      {new Date(v.timestamp * 1000).toLocaleDateString()} ·{" "}
                      <span className="text-[var(--color-accent)]">
                        {v.attestationType}
                      </span>
                    </p>
                  </div>
                  <div
                    className={`text-lg font-bold font-mono ${
                      v.score >= 80
                        ? "text-emerald-400"
                        : v.score >= 60
                        ? "text-amber-400"
                        : "text-red-400"
                    }`}
                  >
                    {v.score}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Score */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <h2 className="text-lg font-semibold text-white mb-5">
              TraceRank Score
            </h2>
            <ScoreBar score={profile.score} />
            <div className="mt-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Payments received</span>
                <span className="text-white font-mono">3</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Sybil-filtered</span>
                <span className="text-white font-mono">0</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Avg. payer score</span>
                <span className="text-white font-mono">0.72</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <h2 className="text-lg font-semibold text-white mb-3">
              On-chain Identity
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--color-muted)]">Standard</span>
                <span className="text-[var(--color-accent)] font-mono">ERC-8004</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-muted)]">Token</span>
                <span className="text-white font-mono">ERC-721</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--color-muted)]">Chain</span>
                <span className="text-white font-mono">Base Sepolia</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── x402 Payment Modal ── */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 max-w-md w-full mx-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-white mb-2">
              Hire Agent #{profile.agentId}
            </h3>
            <p className="text-sm text-[var(--color-muted)] mb-6">
              This agent uses the x402 payment protocol. You&apos;ll authorize a
              micro-payment to access their services.
            </p>

            <div className="rounded-xl bg-[var(--color-surface-light)] border border-[var(--color-border)] p-4 mb-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Amount</span>
                <span className="text-white font-mono font-semibold">0.001 USDC</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Asset</span>
                <span className="text-white font-mono">USDC</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Chain</span>
                <span className="text-white font-mono">Base Sepolia (84532)</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Protocol</span>
                <span className="text-[var(--color-accent)] font-mono">x402 V2</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 rounded-xl border border-[var(--color-border)] text-[var(--color-muted)] font-medium text-sm hover:bg-[var(--color-surface-light)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowModal(false);
                  showToast("Payment simulated successfully! Task dispatched.", "success");
                }}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[var(--color-accent)] to-cyan-600 text-white font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                Simulate Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
