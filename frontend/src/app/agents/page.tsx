"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { ethers } from "ethers";
import {
  IDENTITY_REGISTRY_ADDRESS,
  IDENTITY_REGISTRY_ABI,
  RPC_URL,
} from "@/contracts/config";
import { computeTraceRank } from "@/lib/tracerank";
import ScoreBadge from "@/components/ScoreBadge";
import SkeletonCard from "@/components/SkeletonCard";

interface AgentEntry {
  agentId: number;
  owner: string;
  agentCardURI: string;
  capabilities: string[];
  score: number;
}

function truncateAddress(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    async function fetchAgents() {
      try {
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const iface = new ethers.Interface(IDENTITY_REGISTRY_ABI);
        const eventTopic = iface.getEvent("AgentRegistered")!.topicHash;

        const logs = await provider.getLogs({
          address: IDENTITY_REGISTRY_ADDRESS,
          topics: [eventTopic],
          fromBlock: 0,
          toBlock: "latest",
        });

        const entries: AgentEntry[] = [];
        for (const log of logs) {
          const parsed = iface.parseLog({
            topics: log.topics as string[],
            data: log.data,
          });
          if (!parsed) continue;

          const agentId = Number(parsed.args[0]);
          const owner = parsed.args[1] as string;
          const agentCardURI = parsed.args[2] as string;

          // Placeholder capabilities (real IPFS parsing comes later)
          const caps = ["research", "analysis"];
          const score = await computeTraceRank(agentId);

          entries.push({
            agentId,
            owner,
            agentCardURI,
            capabilities: caps,
            score,
          });
        }

        // If no on-chain agents yet, show demo data
        if (entries.length === 0) {
          const demoAgents = [
            { id: 1, owner: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", caps: ["research", "summarization"] },
            { id: 2, owner: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", caps: ["coding", "review"] },
            { id: 3, owner: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", caps: ["translation", "writing"] },
            { id: 4, owner: "0x90F79bf6EB2c4f870365E785982E1f101E93b906", caps: ["data-analysis", "visualization"] },
            { id: 5, owner: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65", caps: ["security-audit", "monitoring"] },
            { id: 6, owner: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc", caps: ["research", "coding", "testing"] },
          ];

          for (const d of demoAgents) {
            const score = await computeTraceRank(d.id);
            entries.push({
              agentId: d.id,
              owner: d.owner,
              agentCardURI: `ipfs://QmDemo${d.id}`,
              capabilities: d.caps,
              score,
            });
          }
        }

        setAgents(entries);
      } catch {
        // Show demo data on error
        const fallback: AgentEntry[] = [];
        for (let i = 1; i <= 6; i++) {
          fallback.push({
            agentId: i,
            owner: `0x${i.toString().padStart(4, "0")}${"0".repeat(36)}`,
            agentCardURI: `ipfs://QmDemo${i}`,
            capabilities: ["research", "analysis"],
            score: await computeTraceRank(i),
          });
        }
        setAgents(fallback);
      } finally {
        setLoading(false);
      }
    }
    fetchAgents();
  }, []);

  // Filter and sort
  const filteredAgents = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return agents
      .filter(
        (a) =>
          a.owner.toLowerCase().includes(q) ||
          a.agentId.toString().includes(q)
      )
      .sort((a, b) => b.score - a.score);
  }, [agents, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-4xl font-bold text-white mb-3">Agent Directory</h1>
        <p className="text-[var(--color-muted)] text-lg">
          Discover and evaluate registered AI agents. Sorted by TraceRank score.
        </p>
      </div>

      {/* Search */}
      <div className="mb-8">
        <div className="relative max-w-md">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <svg
              className="h-4 w-4 text-[var(--color-muted)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search by address or agent ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-white text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-colors"
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filteredAgents.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-[var(--color-muted)] text-lg">
            No agents found matching &ldquo;{searchQuery}&rdquo;
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAgents.map((agent) => (
            <Link
              key={agent.agentId}
              href={`/agent/${agent.agentId}`}
              className="card-glow group rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 block"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-primary-light)] font-mono">
                  #{agent.agentId}
                </span>
                <ScoreBadge score={agent.score} size="sm" />
              </div>

              {/* Owner */}
              <p className="text-sm text-[var(--color-muted)] mb-1 font-mono">
                {truncateAddress(agent.owner)}
              </p>

              {/* Capabilities */}
              <div className="flex flex-wrap gap-1.5 mt-3 mb-4">
                {agent.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="rounded-full bg-[var(--color-surface-lighter)] px-2.5 py-0.5 text-xs text-[var(--color-muted)]"
                  >
                    {cap}
                  </span>
                ))}
              </div>

              {/* Score bar */}
              <div className="mt-auto">
                <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-lighter)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      agent.score >= 0.7
                        ? "bg-emerald-500"
                        : agent.score >= 0.4
                        ? "bg-amber-500"
                        : "bg-red-500"
                    }`}
                    style={{ width: `${Math.round(agent.score * 100)}%` }}
                  />
                </div>
              </div>

              {/* Hover hint */}
              <p className="text-xs text-[var(--color-muted)] mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                Click to view profile →
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
