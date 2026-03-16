import { ProviderGrid } from "@/components/providers/provider-grid";

export default function ProvidersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Providers</h2>
        <p className="mt-1 text-muted-foreground">
          Connect cloud and local LLM providers to power dataset generation.
        </p>
      </div>

      <ProviderGrid />
    </div>
  );
}
