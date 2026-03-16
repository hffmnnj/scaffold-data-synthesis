"use client";

import { useState } from "react";

import {
  Button,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import type { DatasetStatus } from "@/lib/types/dataset";

interface LockButtonProps {
  datasetId: string;
  status: DatasetStatus;
  onStatusChange: (newStatus: DatasetStatus) => void;
}

export function LockButton({ datasetId, status, onStatusChange }: LockButtonProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleLock = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/datasets/${datasetId}/lock`, {
        method: "POST",
      });

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to lock dataset", "error");
        return;
      }

      toast("Dataset configuration locked", "success");
      onStatusChange("locked");
    } catch {
      toast("Failed to lock dataset", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/datasets/${datasetId}/unlock`, {
        method: "POST",
      });

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to unlock dataset", "error");
        return;
      }

      toast("Dataset unlocked — you can now edit the configuration", "success");
      onStatusChange("draft");
      setConfirmOpen(false);
    } catch {
      toast("Failed to unlock dataset", "error");
    } finally {
      setLoading(false);
    }
  };

  if (status === "draft") {
    return (
      <Button
        size="sm"
        onClick={() => void handleLock()}
        loading={loading}
      >
        Lock Configuration
      </Button>
    );
  }

  if (status === "locked") {
    return (
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogTrigger>
          <Button variant="outline" size="sm">
            Unlock
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unlock Dataset?</DialogTitle>
            <DialogDescription>
              Unlocking will revert the dataset to draft status. You will need to
              re-lock the configuration before generating.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleUnlock()}
              loading={loading}
            >
              Unlock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // For "generating" or "complete" statuses, don't show lock/unlock
  return null;
}
