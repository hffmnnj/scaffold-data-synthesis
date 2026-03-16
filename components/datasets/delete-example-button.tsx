"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui";
import { useToast } from "@/components/ui/toast";

interface DeleteExampleButtonProps {
  exampleId: string;
  datasetId: string;
  onDeleted: () => void;
}

export function DeleteExampleButton({
  exampleId,
  datasetId,
  onDeleted,
}: DeleteExampleButtonProps) {
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/datasets/${datasetId}/examples/${exampleId}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to delete example", "error");
        return;
      }

      toast("Example deleted", "success");
      onDeleted();
    } catch {
      toast("Failed to delete example", "error");
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  if (confirming) {
    return (
      <div className="flex items-center gap-1">
        <Button
          variant="destructive"
          size="sm"
          onClick={() => void handleDelete()}
          loading={deleting}
        >
          Confirm
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setConfirming(false)}
          disabled={deleting}
        >
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setConfirming(true)}
      aria-label="Delete example"
      className="text-muted-foreground hover:text-destructive"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </Button>
  );
}
