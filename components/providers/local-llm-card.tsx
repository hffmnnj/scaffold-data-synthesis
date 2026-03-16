'use client';

import { useMemo, useState } from "react";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { useToast } from "@/components/ui";
import { ProviderStatusBadge } from "@/components/providers/provider-status-badge";

type LocalProviderType = "ollama" | "lmstudio" | "vllm";

interface ProviderRecord {
  id: string;
  type: string;
  name: string;
  status: string;
  baseUrl: string | null;
}

interface DetectionItem {
  available: boolean;
  models: string[];
  baseUrl: string;
}

interface LocalLlmCardProps {
  providers: ProviderRecord[];
  onUpdated: () => Promise<void>;
}

const defaultBaseUrls: Record<LocalProviderType, string> = {
  ollama: "http://localhost:11434",
  lmstudio: "http://localhost:1234",
  vllm: "http://localhost:8000",
};

const names: Record<LocalProviderType, string> = {
  ollama: "Ollama",
  lmstudio: "LM Studio",
  vllm: "vLLM",
};

async function parseError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? "Request failed";
  } catch {
    return "Request failed";
  }
}

export function LocalLlmCard({ providers, onUpdated }: LocalLlmCardProps) {
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vllmUrl, setVllmUrl] = useState(defaultBaseUrls.vllm);
  const [detection, setDetection] = useState<{
    ollama?: DetectionItem;
    lmstudio?: DetectionItem;
  } | null>(null);
  const [loadingType, setLoadingType] = useState<LocalProviderType | null>(null);

  const { toast } = useToast();

  const byType = useMemo(() => {
    return {
      ollama: providers.find((provider) => provider.type === "ollama"),
      lmstudio: providers.find((provider) => provider.type === "lmstudio"),
      vllm: providers.find((provider) => provider.type === "vllm"),
    };
  }, [providers]);

  const detect = async () => {
    setDetecting(true);
    setError(null);
    try {
      const response = await fetch("/api/providers/local/detect", { method: "GET" });
      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      const payload = (await response.json()) as {
        ollama?: DetectionItem;
        lmstudio?: DetectionItem;
      };

      setDetection(payload);
      toast("Local provider detection complete", "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Detection failed";
      setError(message);
    } finally {
      setDetecting(false);
    }
  };

  const connect = async (type: LocalProviderType, baseUrl: string) => {
    setLoadingType(type);
    setError(null);

    try {
      const response = await fetch("/api/providers/local/connect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, baseUrl }),
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      await onUpdated();
      toast(`${names[type]} connected`, "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Connect failed";
      setError(message);
    } finally {
      setLoadingType(null);
    }
  };

  const test = async (type: LocalProviderType) => {
    setLoadingType(type);
    setError(null);

    try {
      const response = await fetch("/api/providers/local/test", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type }),
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      await onUpdated();
      toast(`${names[type]} is reachable`, "success");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Test failed";
      setError(message);
    } finally {
      setLoadingType(null);
    }
  };

  const disconnect = async (type: LocalProviderType) => {
    setLoadingType(type);
    setError(null);

    try {
      const response = await fetch("/api/providers/local/disconnect", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type }),
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      await onUpdated();
      toast(`${names[type]} disconnected`, "default");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Disconnect failed";
      setError(message);
    } finally {
      setLoadingType(null);
    }
  };

  const detectionSummary = (type: "ollama" | "lmstudio") => {
    const item = detection?.[type];
    if (!item) {
      return "Not detected yet";
    }
    if (!item.available) {
      return "Not available";
    }
    return `${item.models.length} model(s) detected`;
  };

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Local Providers</CardTitle>
          <Button variant="outline" size="sm" loading={detecting} onClick={detect}>
            Detect
          </Button>
        </div>
        <CardDescription>
          Detect Ollama and LM Studio automatically. Configure vLLM manually.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3 rounded-md border p-3">
          <div className="flex items-center justify-between">
            <p className="font-medium">Ollama</p>
            <ProviderStatusBadge status={byType.ollama?.status ?? "disconnected"} />
          </div>
          <p className="text-xs text-muted-foreground">{detectionSummary("ollama")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                connect("ollama", detection?.ollama?.baseUrl ?? defaultBaseUrls.ollama)
              }
              loading={loadingType === "ollama"}
            >
              Connect
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => test("ollama")}
              disabled={!byType.ollama}
            >
              Test
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => disconnect("ollama")}
              disabled={!byType.ollama}
            >
              Disconnect
            </Button>
          </div>
        </div>

        <div className="space-y-3 rounded-md border p-3">
          <div className="flex items-center justify-between">
            <p className="font-medium">LM Studio</p>
            <ProviderStatusBadge status={byType.lmstudio?.status ?? "disconnected"} />
          </div>
          <p className="text-xs text-muted-foreground">{detectionSummary("lmstudio")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                connect(
                  "lmstudio",
                  detection?.lmstudio?.baseUrl ?? defaultBaseUrls.lmstudio,
                )
              }
              loading={loadingType === "lmstudio"}
            >
              Connect
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => test("lmstudio")}
              disabled={!byType.lmstudio}
            >
              Test
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => disconnect("lmstudio")}
              disabled={!byType.lmstudio}
            >
              Disconnect
            </Button>
          </div>
        </div>

        <div className="space-y-3 rounded-md border p-3">
          <div className="flex items-center justify-between">
            <p className="font-medium">vLLM</p>
            <ProviderStatusBadge status={byType.vllm?.status ?? "disconnected"} />
          </div>
          <Input
            label="Manual Base URL"
            value={vllmUrl}
            onChange={(event) => setVllmUrl(event.target.value)}
            placeholder="http://localhost:8000"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => connect("vllm", vllmUrl)}
              loading={loadingType === "vllm"}
            >
              Connect
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => test("vllm")}
              disabled={!byType.vllm}
            >
              Test
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => disconnect("vllm")}
              disabled={!byType.vllm}
            >
              Disconnect
            </Button>
          </div>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
