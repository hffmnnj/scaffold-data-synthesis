"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import Link from "next/link";

import { Select, Spinner } from "@/components/ui";
import { ModelSelector } from "@/components/providers/model-selector";

const ModelStepSchema = z.object({
  providerId: z.string().min(1, "Please select a provider"),
  modelId: z.string().min(1, "Please select a model"),
});

export type ModelStepData = z.infer<typeof ModelStepSchema>;

interface ProviderRecord {
  id: string;
  name: string;
  type: string;
  status: string;
}

interface WizardStepModelProps {
  data: ModelStepData;
  onChange: (data: ModelStepData) => void;
  errors: Record<string, string>;
}

export { ModelStepSchema };

export function WizardStepModel({ data, onChange, errors }: WizardStepModelProps) {
  const [providers, setProviders] = useState<ProviderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProviders = async () => {
      try {
        const response = await fetch("/api/providers");
        if (!response.ok) return;
        const payload = (await response.json()) as { providers?: ProviderRecord[] };
        const connected = (payload.providers ?? []).filter(
          (p) => p.status === "connected",
        );
        setProviders(connected);
      } finally {
        setLoading(false);
      }
    };

    void fetchProviders();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (providers.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold">Select Model</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose which LLM provider and model to use for generation.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <h4 className="text-lg font-semibold">No Providers Connected</h4>
          <p className="mt-2 text-sm text-muted-foreground max-w-sm">
            You need at least one connected provider to generate datasets.
            Connect a provider first, then come back to create your dataset.
          </p>
          <Link
            href="/dashboard/providers"
            className="mt-4 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
          >
            Go to Providers
          </Link>
        </div>
      </div>
    );
  }

  const providerOptions = providers.map((p) => ({
    value: p.id,
    label: `${p.name} (${p.type})`,
  }));

  const selectedProvider = providers.find((p) => p.id === data.providerId);
  const modelSelectorProviders = selectedProvider
    ? [{ id: selectedProvider.id, name: selectedProvider.name }]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Select Model</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose which LLM provider and model to use for generation.
        </p>
      </div>

      <Select
        label="Provider"
        options={providerOptions}
        value={data.providerId}
        onChange={(e) => onChange({ ...data, providerId: e.target.value, modelId: "" })}
        placeholder="Select a provider"
        error={errors.providerId}
      />

      {data.providerId && (
        <div className="space-y-1.5">
          <ModelSelector
            providers={modelSelectorProviders}
            value={data.modelId}
            onChange={(modelId) => onChange({ ...data, modelId })}
          />
          {errors.modelId && (
            <p className="text-xs text-destructive" role="alert">
              {errors.modelId}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
