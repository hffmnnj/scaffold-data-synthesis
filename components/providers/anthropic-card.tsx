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

interface AnthropicCardProps {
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

export function AnthropicCard({ provider, onUpdated }: AnthropicCardProps) {
  const [apiKey, setApiKey] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<
    "connect" | "test" | "disconnect" | "setup" | null
  >(null);

  const { toast } = useToast();
  const isConnected = provider?.status === "connected";
  const disabled = useMemo(() => loadingAction !== null, [loadingAction]);

  const connect = async () => {
    setError(null);
    setLoadingAction("connect");

    try {
      const response = await fetch("/api/providers/anthropic/connect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      setApiKey("");
      await onUpdated();
      toast("Anthropic connected", "success");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Failed to connect";
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  };

  const connectWithSetupToken = async () => {
    setError(null);
    setLoadingAction("setup");

    try {
      const response = await fetch("/api/providers/anthropic/setup-token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ setupToken }),
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      setSetupToken("");
      await onUpdated();
      toast("Anthropic connected with setup token", "success");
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
      const response = await fetch("/api/providers/anthropic/test", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      await onUpdated();
      toast("Anthropic connection is healthy", "success");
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
      const response = await fetch("/api/providers/anthropic/disconnect", {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(await parseError(response));
      }

      await onUpdated();
      toast("Anthropic disconnected", "default");
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Failed to disconnect";
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Anthropic</CardTitle>
          <ProviderStatusBadge status={provider?.status ?? "disconnected"} />
        </div>
        <CardDescription>
          Connect Claude models with an API key or setup token.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          label="API Key (Recommended)"
          type="password"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          placeholder="sk-ant-..."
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
              <p className="text-xs text-amber-600">
                ⚠️ Using a setup token with third-party tools may violate Anthropic&apos;s
                Terms of Service. Use at your own risk.
              </p>
              <Input
                label="Setup Token (Advanced)"
                type="password"
                value={setupToken}
                onChange={(event) => setSetupToken(event.target.value)}
                placeholder="setup-token..."
              />
              <Button
                variant="outline"
                onClick={connectWithSetupToken}
                loading={loadingAction === "setup"}
                disabled={disabled || setupToken.length < 20}
              >
                Connect with Setup Token
              </Button>
            </div>
          ) : null}
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
