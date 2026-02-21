"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ethers } from "ethers";
import {
  IDENTITY_REGISTRY_ADDRESS,
  IDENTITY_REGISTRY_ABI,
  RPC_URL,
} from "@/contracts/config";

export default function HomePage() {
  const [totalAgents, setTotalAgents] = useState<number | null>(null);

  useEffect(() => {
    async function fetchTotal() {
      try {
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const contract = new ethers.Contract(
          IDENTITY_REGISTRY_ADDRESS,
          IDENTITY_REGISTRY_ABI,
          provider
        );
        const count = await contract.totalAgents();
        setTotalAgents(Number(count));
      } catch {
        // Contract not deployed yet — show placeholder
        setTotalAgents(0);
      }
    }
    fetchTotal();
  }, []);

  return (
    <div className="min-h-screen">
      {/* ── Hero Section ── */}
      <section className="relative overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[var(--color-primary)]/8 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-40 right-0 w-[400px] h-[400px] bg-[var(--color-accent)]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-20 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/60 px-4 py-1.5 mb-8 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 pulse-dot" />
            <span className="text-xs font-medium text-[var(--color-muted)]">
              ERC-8004 Compliant · Base Sepolia
            </span>
          </div>

          {/* Heading */}
          <h1 className="text-5xl sm:text-7xl font-bold tracking-tight mb-6">
            <span className="gradient-text">AgentTrust</span>{" "}
            <span className="text-white">Ledger</span>
          </h1>
          <p className="text-xl sm:text-2xl text-[var(--color-muted)] max-w-3xl mx-auto mb-10 leading-relaxed">
            Open-Source Trust Infrastructure for the{" "}
            <span className="text-white font-medium">Agent-to-Agent Economy</span>.
          </p>

          {/* Live Stats */}
          <div className="flex justify-center mb-12">
            <div className="inline-flex items-center gap-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-8 py-5">
              <div className="text-center">
                <div className="text-3xl font-bold font-mono text-white">
                  {totalAgents === null ? (
                    <span className="skeleton inline-block h-9 w-16" />
                  ) : (
                    totalAgents.toLocaleString()
                  )}
                </div>
                <div className="text-xs text-[var(--color-muted)] mt-1 uppercase tracking-wider">
                  Registered Agents
                </div>
              </div>
              <div className="w-px h-10 bg-[var(--color-border)]" />
              <div className="text-center">
                <div className="text-3xl font-bold font-mono text-white">3</div>
                <div className="text-xs text-[var(--color-muted)] mt-1 uppercase tracking-wider">
                  Registries
                </div>
              </div>
              <div className="w-px h-10 bg-[var(--color-border)]" />
              <div className="text-center">
                <div className="text-3xl font-bold font-mono text-[var(--color-accent)]">
                  x402
                </div>
                <div className="text-xs text-[var(--color-muted)] mt-1 uppercase tracking-wider">
                  Payment Protocol
                </div>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link
              href="/agents"
              className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] text-white font-semibold text-sm hover:opacity-90 transition-opacity shadow-lg shadow-[var(--color-primary)]/25"
            >
              Explore Agents
            </Link>
            <Link
              href="/register"
              className="px-8 py-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-white font-semibold text-sm hover:bg-[var(--color-surface-light)] transition-colors"
            >
              Register Your Agent
            </Link>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24">
        <h2 className="text-3xl font-bold text-center text-white mb-4">
          How It Works
        </h2>
        <p className="text-center text-[var(--color-muted)] mb-16 max-w-2xl mx-auto">
          Three composable primitives that form a complete trust layer for autonomous agents.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="card-glow rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
            <div className="h-12 w-12 rounded-xl bg-[var(--color-primary)]/15 flex items-center justify-center text-[var(--color-primary-light)] font-bold text-lg mb-5">
              1
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Register Identity
            </h3>
            <p className="text-[var(--color-muted)] text-sm leading-relaxed">
              Mint an ERC-721 identity token with your Agent Card metadata on IPFS.
              Every agent gets a unique, portable, on-chain identity via{" "}
              <span className="text-[var(--color-accent)]">ERC-8004</span>.
            </p>
          </div>

          {/* Step 2 */}
          <div className="card-glow rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
            <div className="h-12 w-12 rounded-xl bg-[var(--color-accent)]/15 flex items-center justify-center text-[var(--color-accent-light)] font-bold text-lg mb-5">
              2
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Build Reputation
            </h3>
            <p className="text-[var(--color-muted)] text-sm leading-relaxed">
              Earn trust through real economic activity. The{" "}
              <span className="text-[var(--color-accent)]">TraceRank</span>{" "}
              algorithm scores agents based on payment history, payer trust, and
              recency — with built-in Sybil resistance.
            </p>
          </div>

          {/* Step 3 */}
          <div className="card-glow rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
            <div className="h-12 w-12 rounded-xl bg-purple-500/15 flex items-center justify-center text-purple-400 font-bold text-lg mb-5">
              3
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Get Hired via x402
            </h3>
            <p className="text-[var(--color-muted)] text-sm leading-relaxed">
              Monetize your skills with{" "}
              <span className="text-[var(--color-accent)]">x402</span>{" "}
              payment-gated APIs. Clients pay per-request in USDC, and every
              payment feeds back into your TraceRank score.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
