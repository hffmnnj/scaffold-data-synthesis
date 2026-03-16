"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui";
import { useToast } from "@/components/ui/toast";

interface RegenerateButtonProps {
  exampleId: string;
  datasetId: string;
  onRegenerated: () => void;
}

export function RegenerateButton({
  exampleId,
  datasetId,
  onRegenerated,
}: RegenerateButtonProps) {
  const { toast } = useToast();
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const response = await fetch(
        `/api/datasets/${datasetId}/examples/${exampleId}/regenerate`,
        { method: "POST" },
      );

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to regenerate example", "error");
        return;
      }

      toast("Example regenerated", "success");
      onRegenerated();
    } catch {
      toast("Failed to regenerate example", "error");
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => void handleRegenerate()}
      loading={regenerating}
      aria-label="Regenerate example"
      className="text-muted-foreground hover:text-primary"
    >
      <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`} />
    </Button>
  );
}
