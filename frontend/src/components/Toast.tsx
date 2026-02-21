"use client";

import { useState } from "react";

interface ToastProps {
  message: string;
  type?: "success" | "error" | "info";
  onClose: () => void;
}

export function Toast({ message, type = "success", onClose }: ToastProps) {
  const colors = {
    success: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
    error: "bg-red-500/15 border-red-500/30 text-red-400",
    info: "bg-blue-500/15 border-blue-500/30 text-blue-400",
  }[type];

  const icons = {
    success: "✓",
    error: "✕",
    info: "ℹ",
  }[type];

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-5 py-3.5 shadow-2xl backdrop-blur-xl ${colors} animate-[slideUp_0.3s_ease-out]`}
    >
      <span className="text-lg">{icons}</span>
      <span className="text-sm font-medium">{message}</span>
      <button
        onClick={onClose}
        className="ml-2 text-white/40 hover:text-white transition-colors"
      >
        ✕
      </button>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  function showToast(message: string, type: "success" | "error" | "info" = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  function ToastContainer() {
    if (!toast) return null;
    return <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />;
  }

  return { showToast, ToastContainer };
}
