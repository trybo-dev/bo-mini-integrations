"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type ProviderKey = "fakefit" | "fakering";

interface ProviderProps {
  key: ProviderKey;
  displayName: string;
  description: string;
  connected: boolean;
  lastSyncAt: number | null;
  recordCount: number;
}

export function IntegrationCard({ provider }: { provider: ProviderProps }) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "connect" | "sync" | "disconnect">(null);
  const [error, setError] = useState<string | null>(null);

  async function onConnect() {
    setBusy("connect");
    setError(null);
    try {
      const res = await fetch(`/api/integrations/${provider.key}/start`, {
        method: "POST",
      });
      const json = (await res.json()) as { authUrl?: string; error?: string };
      if (!res.ok || !json.authUrl) {
        throw new Error(json.error ?? `start failed (${res.status})`);
      }
      window.location.href = json.authUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "connect failed");
      setBusy(null);
    }
  }

  async function onSync() {
    setBusy("sync");
    setError(null);
    try {
      const res = await fetch(`/api/integrations/${provider.key}/sync`, {
        method: "POST",
      });
      const json = (await res.json()) as { added?: number; error?: string };
      if (!res.ok) throw new Error(json.error ?? `sync failed (${res.status})`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "sync failed");
    } finally {
      setBusy(null);
    }
  }

  async function onDisconnect() {
    setBusy("disconnect");
    setError(null);
    try {
      const res = await fetch(`/api/integrations/${provider.key}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`disconnect failed (${res.status})`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "disconnect failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-semibold text-[15px]">{provider.displayName}</h2>
            <StatusPill connected={provider.connected} />
          </div>
          <p className="text-sm text-[color:var(--text-muted)] leading-relaxed">
            {provider.description}
          </p>
        </div>
      </div>

      {provider.connected ? (
        <div className="text-xs text-[color:var(--text-muted)] mb-4 flex gap-4 flex-wrap">
          <span>
            <strong className="text-[color:var(--text)]">{provider.recordCount}</strong> records synced
          </span>
          <span>
            Last sync:{" "}
            <strong className="text-[color:var(--text)]">
              {provider.lastSyncAt ? formatRelative(provider.lastSyncAt) : "never"}
            </strong>
          </span>
        </div>
      ) : null}

      <div className="flex gap-2 flex-wrap">
        {provider.connected ? (
          <>
            <Button onClick={onSync} disabled={busy !== null} variant="primary">
              {busy === "sync" ? "Syncing…" : "Sync now"}
            </Button>
            <Button onClick={onDisconnect} disabled={busy !== null} variant="ghost">
              {busy === "disconnect" ? "Disconnecting…" : "Disconnect"}
            </Button>
          </>
        ) : (
          <Button onClick={onConnect} disabled={busy !== null} variant="primary">
            {busy === "connect" ? "Starting…" : `Connect ${provider.displayName}`}
          </Button>
        )}
      </div>

      {error ? (
        <p className="text-xs text-[#fb7185] mt-3">
          <strong>Error:</strong> {error}
        </p>
      ) : null}
    </div>
  );
}

function StatusPill({ connected }: { connected: boolean }) {
  return (
    <span
      className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full"
      style={{
        background: connected
          ? "color-mix(in srgb, var(--success) 18%, transparent)"
          : "color-mix(in srgb, var(--text-muted) 18%, transparent)",
        color: connected ? "var(--success)" : "var(--text-muted)",
      }}
    >
      {connected ? "Connected" : "Not connected"}
    </span>
  );
}

function Button({
  children,
  onClick,
  disabled,
  variant,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant: "primary" | "ghost";
}) {
  const styles =
    variant === "primary"
      ? "bg-[color:var(--accent)] text-white hover:opacity-90"
      : "bg-[color:var(--surface-2)] text-[color:var(--text)] hover:bg-[#272733]";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${styles}`}
    >
      {children}
    </button>
  );
}

function formatRelative(ts: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}
