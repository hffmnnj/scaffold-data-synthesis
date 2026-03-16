"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui";
import { useToast } from "@/components/ui/toast";

interface DedupButtonProps {
  datasetId: string;
  onComplete?: () => void;
}

export function DedupButton({ datasetId, onComplete }: DedupButtonProps) {
  const { toast } = useToast();
  const [checking, setChecking] = useState(false);

  const handleDedup = async () => {
    setChecking(true);
    try {
      const response = await fetch(
        `/api/datasets/${datasetId}/deduplicate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ threshold: 0.9 }),
        },
      );

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to check duplicates", "error");
        return;
      }

      const data = (await response.json()) as {
        duplicatesFound: number;
        threshold: number;
      };

      if (data.duplicatesFound === 0) {
        toast("No duplicates found", "success");
      } else {
        toast(
          `Found ${data.duplicatesFound} duplicate${data.duplicatesFound !== 1 ? "s" : ""} (marked in preview)`,
          "warning",
        );
      }

      onComplete?.();
    } catch {
      toast("Failed to check duplicates", "error");
    } finally {
      setChecking(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => void handleDedup()}
      loading={checking}
    >
      <Search className="h-3.5 w-3.5 mr-1" />
      {checking ? "Checking..." : "Check Duplicates"}
    </Button>
  );
}
