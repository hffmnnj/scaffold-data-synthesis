"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  Spinner,
} from "@/components/ui";

import { ExampleRow } from "./example-row";
import { BatchActions } from "./batch-actions";

type StatusFilter = "all" | "valid" | "invalid" | "duplicate";

interface ExampleRecord {
  id: string;
  input: string;
  output: string;
  status: string;
}

interface PreviewTableProps {
  datasetId: string;
}

const PAGE_SIZE = 50;

export function PreviewTable({ datasetId }: PreviewTableProps) {
  const [examples, setExamples] = useState<ExampleRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const fetchExamples = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      const response = await fetch(
        `/api/datasets/${datasetId}/examples?${params.toString()}`,
      );

      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as {
        examples: ExampleRecord[];
        total: number;
        page: number;
        totalPages: number;
      };

      setExamples(data.examples);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [datasetId, page, statusFilter]);

  useEffect(() => {
    void fetchExamples();
  }, [fetchExamples]);

  const handleSelect = (id: string, selected: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (selected) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(examples.map((e) => e.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleRefresh = () => {
    setSelectedIds(new Set());
    void fetchExamples();
  };

  const allSelected =
    examples.length > 0 && examples.every((e) => selectedIds.has(e.id));

  const startIndex = (page - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Filter:</span>
          {(["all", "valid", "invalid", "duplicate"] as const).map((s) => (
            <Button
              key={s}
              variant={statusFilter === s ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setStatusFilter(s);
                setPage(1);
                setSelectedIds(new Set());
              }}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          ))}
        </div>
        <span className="text-sm text-muted-foreground">
          {total > 0
            ? `${startIndex}–${endIndex} of ${total.toLocaleString()} examples`
            : "No examples"}
        </span>
      </div>

      {/* Batch actions */}
      <BatchActions
        datasetId={datasetId}
        selectedIds={Array.from(selectedIds)}
        onDeleted={handleRefresh}
        onClearSelection={() => setSelectedIds(new Set())}
      />

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : examples.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <p className="text-lg font-medium">No examples found</p>
          <p className="text-sm">
            {statusFilter !== "all"
              ? "Try changing the filter."
              : "Generate some examples first."}
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                  aria-label="Select all examples"
                />
              </TableHead>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Instruction</TableHead>
              <TableHead>Output</TableHead>
              <TableHead className="w-24">Status</TableHead>
              <TableHead className="w-24">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {examples.map((example, i) => (
              <ExampleRow
                key={example.id}
                example={example}
                index={startIndex + i}
                datasetId={datasetId}
                selected={selectedIds.has(example.id)}
                onSelect={handleSelect}
                onDeleted={handleRefresh}
                onRegenerated={handleRefresh}
              />
            ))}
          </TableBody>
        </Table>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
