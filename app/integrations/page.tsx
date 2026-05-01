import { getCurrentUser } from "@/lib/store";
import { listProviders } from "@/lib/providers";
import {
  listActiveIntegrations,
  getLastSyncAt,
  getSyncedRecords,
} from "@/lib/integrations";
import { IntegrationCard } from "@/components/integration-card";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage(props: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const params = await props.searchParams;
  const user = await getCurrentUser();
  const active = new Set(listActiveIntegrations(user.id));

  const providers = listProviders().map((p) => ({
    key: p.key,
    displayName: p.displayName,
    description: p.description,
    connected: active.has(p.key),
    lastSyncAt: getLastSyncAt(user.id, p.key),
    recordCount: getSyncedRecords(user.id, p.key).length,
  }));

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.16em] text-[color:var(--accent)] font-bold mb-2">
          bo-mini · simulator
        </p>
        <h1 className="text-2xl font-semibold mb-1">Integrations</h1>
        <p className="text-sm text-[color:var(--text-muted)]">
          Signed in as <span className="text-[color:var(--text)] font-medium">{user.name}</span>{" "}
          ({user.timezone}). Connect a provider to pull sleep data through the
          full OAuth flow — the providers run inside this same Next.js app.
        </p>
      </header>

      {params.connected ? (
        <Banner kind="success">
          Connected to <strong>{params.connected}</strong>. Initial sync is
          running in the background.
        </Banner>
      ) : null}
      {params.error ? (
        <Banner kind="error">
          OAuth flow failed: <code>{params.error}</code>
        </Banner>
      ) : null}

      <div className="space-y-4">
        {providers.map((p) => (
          <IntegrationCard key={p.key} provider={p} />
        ))}
      </div>

      <footer className="mt-12 text-xs text-[color:var(--text-muted)] leading-relaxed">
        Tokens and synced records live in module-level memory and reset on cold
        start. Read <code>README.md</code> and <code>TASK.md</code> for context.
      </footer>
    </main>
  );
}

function Banner({
  kind,
  children,
}: {
  kind: "success" | "error";
  children: React.ReactNode;
}) {
  const color =
    kind === "success" ? "var(--success)" : "#fb7185";
  return (
    <div
      className="mb-6 rounded-lg border px-4 py-3 text-sm"
      style={{
        borderColor: `color-mix(in srgb, ${color} 40%, transparent)`,
        background: `color-mix(in srgb, ${color} 12%, transparent)`,
        color: "var(--text)",
      }}
    >
      {children}
    </div>
  );
}
