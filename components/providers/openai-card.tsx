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

interface ProviderRecord {
  id: string;
  type: string;
  name: string;
  status: string;
  modelId: string | null;
}

interface OpenAiCardProps {
  provider?: ProviderRecord;
  onUpdated: () => Promise<void>;
}

async function parseError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? "Request failed";
  } catch {
    return "Request failed";
  }
}

export function OpenAiCard({ provider, onUpdated }: OpenAiCardProps) {
  const [apiKey, setApiKey] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<
    "connect" | "test" | "disconnect" | null
  >(null);

  const { toast } = useToast();
  const isConnected = provider?.status === "connected";
  const disabled = useMemo(() => loadingAction !== null, [loadingAction]);

  const connect = async () => {
    setError(null);
    setLoadingAction("connect");

    try {
      const response = await fetch("/api/providers/openai/connect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      setApiKey("");
      await onUpdated();
      toast("OpenAI connected", "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Failed to connect";
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  };

  const test = async () => {
    setError(null);
    setLoadingAction("test");

    try {
      const response = await fetch("/api/providers/openai/test", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      await onUpdated();
      toast("OpenAI connection is healthy", "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Connection test failed";
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  };

  const disconnect = async () => {
    setError(null);
    setLoadingAction("disconnect");

    try {
      const response = await fetch("/api/providers/openai/disconnect", {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      await onUpdated();
      toast("OpenAI disconnected", "default");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Failed to disconnect";
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  };

  const startOAuthFlow = () => {
    window.location.href = "/api/auth/openai/authorize";
  };

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle>OpenAI</CardTitle>
          <ProviderStatusBadge status={provider?.status ?? "disconnected"} />
        </div>
        <CardDescription>
          Connect GPT models with API key auth or optional OAuth.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          label="API Key (Recommended)"
          type="password"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          placeholder="sk-..."
        />

        <div className="flex flex-wrap gap-2">
          <Button onClick={connect} loading={loadingAction === "connect"} disabled={disabled || apiKey.length < 20}>
            Connect
          </Button>
          <Button
            variant="secondary"
            onClick={test}
            loading={loadingAction === "test"}
            disabled={disabled || !isConnected}
          >
            Test Connection
          </Button>
          <Button
            variant="destructive"
            onClick={disconnect}
            loading={loadingAction === "disconnect"}
            disabled={disabled || !provider}
          >
            Disconnect
          </Button>
        </div>

        <div className="rounded-md border border-dashed p-3">
          <button
            type="button"
            className="text-sm font-medium"
            onClick={() => setShowAdvanced((current) => !current)}
          >
            {showAdvanced ? "Hide Advanced" : "Show Advanced"}
          </button>

          {showAdvanced ? (
            <div className="mt-3 space-y-3">
              <p className="text-xs text-muted-foreground">OAuth is optional and intended for Codex-compatible account flows.</p>
              <Button variant="outline" onClick={startOAuthFlow} disabled={disabled}>
                Sign in with OpenAI
              </Button>
            </div>
          ) : null}
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
