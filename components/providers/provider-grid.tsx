'use client';

import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui";
import { useToast } from "@/components/ui";
import { AnthropicCard } from "@/components/providers/anthropic-card";
import { LocalLlmCard } from "@/components/providers/local-llm-card";
import { OpenAiCard } from "@/components/providers/openai-card";

interface ProviderRecord {
  id: string;
  type: string;
  name: string;
  status: string;
  baseUrl: string | null;
  modelId: string | null;
}

const PROVIDER_TYPES = ["anthropic", "openai", "ollama", "lmstudio", "vllm"];

export function ProviderGrid() {
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<ProviderRecord[]>([]);
  const [detecting, setDetecting] = useState(false);

  const { toast } = useToast();

  const loadProviders = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/providers", { method: "GET" });
      if (!response.ok) {
        setProviders([]);
        return;
      }

      const payload = (await response.json()) as { providers?: ProviderRecord[] };
      setProviders(payload.providers ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProviders();
  }, []);

  const connectedCount = useMemo(() => {
    const connectedTypes = new Set(
      providers.filter((provider) => provider.status === "connected").map((provider) => provider.type),
    );

    return PROVIDER_TYPES.filter((type) => connectedTypes.has(type)).length;
  }, [providers]);

  const detectLocalProviders = async () => {
    setDetecting(true);

    try {
      const response = await fetch("/api/providers/local/detect", { method: "GET" });
      if (!response.ok) {
        toast("Local provider detection failed", "error");
        return;
      }

      toast("Local providers scanned", "success");
    } finally {
      setDetecting(false);
    }
  };

  const anthropic = providers.find((provider) => provider.type === "anthropic");
  const openai = providers.find((provider) => provider.type === "openai");
  const localProviders = providers.filter((provider) =>
    ["ollama", "lmstudio", "vllm"].includes(provider.type),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-4">
        <div>
          <p className="text-sm text-muted-foreground">Overall connection summary</p>
          <p className="text-lg font-semibold">
            {connectedCount} of {PROVIDER_TYPES.length} providers connected
          </p>
        </div>
        <Button variant="outline" onClick={detectLocalProviders} loading={detecting}>
          Detect Local Providers
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading providers...</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <AnthropicCard provider={anthropic} onUpdated={loadProviders} />
          <OpenAiCard provider={openai} onUpdated={loadProviders} />
          <div className="lg:col-span-2">
            <LocalLlmCard providers={localProviders} onUpdated={loadProviders} />
          </div>
        </div>
      )}
    </div>
  );
}
