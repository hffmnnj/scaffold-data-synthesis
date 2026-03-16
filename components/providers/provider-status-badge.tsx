import { Badge } from "@/components/ui";

interface ProviderStatusBadgeProps {
  status: string;
}

export function ProviderStatusBadge({ status }: ProviderStatusBadgeProps) {
  if (status === "connected") {
    return <Badge variant="success">Connected</Badge>;
  }

  if (status === "connecting") {
    return <Badge variant="warning">Connecting</Badge>;
  }

  if (status === "error") {
    return <Badge variant="destructive">Error</Badge>;
  }

  return <Badge variant="outline">Disconnected</Badge>;
}
