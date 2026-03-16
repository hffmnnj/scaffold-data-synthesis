"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";

interface BatchActionsProps {
  datasetId: string;
  selectedIds: string[];
  onDeleted: () => void;
  onClearSelection: () => void;
}

export function BatchActions({
  datasetId,
  selectedIds,
  onDeleted,
  onClearSelection,
}: BatchActionsProps) {
  const { toast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (selectedIds.length === 0) {
    return null;
  }

  const handleBatchDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/datasets/${datasetId}/examples/batch-delete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedIds }),
        },
      );

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to delete examples", "error");
        return;
      }

      const data = (await response.json()) as { deleted: number };
      toast(`Deleted ${data.deleted} example${data.deleted !== 1 ? "s" : ""}`, "success");
      setDeleteOpen(false);
      onClearSelection();
      onDeleted();
    } catch {
      toast("Failed to delete examples", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-2">
        <span className="text-sm text-muted-foreground">
          {selectedIds.length} selected
        </span>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 className="h-3.5 w-3.5 mr-1" />
          Delete selected ({selectedIds.length})
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearSelection}
        >
          Clear selection
        </Button>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {selectedIds.length} examples?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The selected examples will be
              permanently deleted from this dataset.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleBatchDelete()}
              loading={deleting}
            >
              Delete {selectedIds.length} examples
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
