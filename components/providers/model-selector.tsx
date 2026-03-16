'use client';

import { useEffect, useMemo, useState } from "react";

import { Button, Input, Select } from "@/components/ui";

interface ProviderOption {
  id: string;
  name: string;
}

interface ProviderModel {
  id: string;
  name: string;
  contextLength?: number;
}

interface ModelSelectorProps {
  providers: ProviderOption[];
  value: string;
  onChange: (modelId: string) => void;
}

export function ModelSelector({ providers, value, onChange }: ModelSelectorProps) {
  const [loading, setLoading] = useState(false);
  const [manualValue, setManualValue] = useState("");
  const [byProvider, setByProvider] = useState<Record<string, ProviderModel[]>>({});

  const loadModels = async (refresh = false) => {
    setLoading(true);
    try {
      const entries = await Promise.all(
        providers.map(async (provider) => {
          const response = await fetch(
            `/api/providers/${provider.id}/models${refresh ? "?refresh=1" : ""}`,
            { method: "GET" },
          );

          if (!response.ok) {
            return [provider.id, []] as const;
          }

          const payload = (await response.json()) as { models?: ProviderModel[] };
          return [provider.id, payload.models ?? []] as const;
        }),
      );

      setByProvider(Object.fromEntries(entries));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (providers.length > 0) {
      void loadModels();
    }
  }, [providers]);

  const options = useMemo(() => {
    return providers.flatMap((provider) => {
      const models = byProvider[provider.id] ?? [];
      return models.map((model) => ({
        value: model.id,
        label: model.contextLength
          ? `${provider.name} · ${model.name} (${model.contextLength})`
          : `${provider.name} · ${model.name}`,
      }));
    });
  }, [byProvider, providers]);

  return (
    <div className="space-y-3">
      <Select
        label="Model"
        options={options}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={loading ? "Loading models..." : "Select a model"}
      />

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" loading={loading} onClick={() => void loadModels(true)}>
          Refresh
        </Button>
      </div>

      <Input
        label="Or enter model name manually"
        value={manualValue}
        onChange={(event) => setManualValue(event.target.value)}
        placeholder="custom-model-name"
      />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onChange(manualValue.trim())}
        disabled={manualValue.trim().length === 0}
      >
        Use Manual Model
      </Button>
    </div>
  );
}
