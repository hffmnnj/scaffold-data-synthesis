"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, Lock, Trash2, Play, Eye } from "lucide-react";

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
import type { DatasetStatus } from "@/lib/types/dataset";

interface DatasetActionsProps {
  datasetId: string;
  status: DatasetStatus;
  onDelete: () => void;
  onStatusChange: (newStatus: DatasetStatus) => void;
}

export function DatasetActions({
  datasetId,
  status,
  onDelete,
  onStatusChange,
}: DatasetActionsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [locking, setLocking] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(`/api/datasets/${datasetId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to delete dataset", "error");
        return;
      }

      toast("Dataset deleted", "success");
      setDeleteOpen(false);
      onDelete();
    } catch {
      toast("Failed to delete dataset", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleLock = async () => {
    setLocking(true);
    try {
      const response = await fetch(`/api/datasets/${datasetId}/lock`, {
        method: "POST",
      });

      if (!response.ok) {
        const err = (await response.json()) as { error?: string };
        toast(err.error ?? "Failed to lock dataset", "error");
        return;
      }

      toast("Dataset locked", "success");
      onStatusChange("locked");
    } catch {
      toast("Failed to lock dataset", "error");
    } finally {
      setLocking(false);
      setMenuOpen(false);
    }
  };

  return (
    <>
      <div className="relative">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Dataset actions"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>

        {menuOpen && (
          <>
            {/* Backdrop to close menu */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setMenuOpen(false)}
              role="presentation"
            />
            <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-md border bg-background py-1 shadow-lg">
              {status === "draft" && (
                <>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
                    onClick={() => {
                      setMenuOpen(false);
                      router.push(`/dashboard/datasets/${datasetId}/edit`);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
                    onClick={() => void handleLock()}
                    disabled={locking}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {locking ? "Locking..." : "Lock Configuration"}
                  </button>
                </>
              )}

              {status === "locked" && (
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
                  onClick={() => {
                    setMenuOpen(false);
                    router.push("/dashboard/generate");
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Generate
                </button>
              )}

              {(status === "complete" || status === "generating") && (
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
                  onClick={() => {
                    setMenuOpen(false);
                    router.push(`/dashboard/datasets/${datasetId}/preview`);
                  }}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </button>
              )}

              {status !== "generating" && (
                <>
                  <div className="my-1 border-t" />
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                    onClick={() => {
                      setMenuOpen(false);
                      setDeleteOpen(true);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Dataset?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The dataset configuration and all
              associated data will be permanently deleted.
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
              onClick={() => void handleDelete()}
              loading={deleting}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
