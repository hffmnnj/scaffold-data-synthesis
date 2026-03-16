"use client";

import { useCallback, useEffect, useState } from "react";
import { Database } from "lucide-react";

import { Spinner } from "@/components/ui";
import type { DatasetStatus } from "@/lib/types/dataset";
import { DatasetCard } from "./dataset-card";

interface DatasetProvider {
  id: string;
  name: string;
  type: string;
  status: string;
}

interface DatasetRecord {
  id: string;
  name: string;
  domain: string;
  taskType: string;
  format: string;
  targetSize: number;
  status: string;
  providerId: string;
  modelId: string;
  createdAt: string;
  provider?: DatasetProvider | null;
}

type FilterTab = "all" | DatasetStatus;

interface DatasetListProps {
  initialFilter?: FilterTab;
}

const FILTER_TABS: Array<{ value: FilterTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "locked", label: "Locked" },
  { value: "generating", label: "Generating" },
  { value: "complete", label: "Complete" },
];

const SORT_OPTIONS = [
  { value: "createdAt", label: "Created Date" },
  { value: "name", label: "Name" },
] as const;

type SortField = (typeof SORT_OPTIONS)[number]["value"];

export function DatasetList({ initialFilter = "all" }: DatasetListProps) {
  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>(initialFilter);
  const [sortBy, setSortBy] = useState<SortField>("createdAt");

  const fetchDatasets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filter !== "all") {
        params.set("status", filter);
      }

      const response = await fetch(`/api/datasets?${params.toString()}`);
      if (!response.ok) {
        throw new Error("Failed to fetch datasets");
      }

      const payload = (await response.json()) as { datasets: DatasetRecord[] };
      setDatasets(payload.datasets);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load datasets";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void fetchDatasets();
  }, [fetchDatasets]);

  const sortedDatasets = [...datasets].sort((a, b) => {
    if (sortBy === "name") {
      return a.name.localeCompare(b.name);
    }
    // Default: createdAt desc
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleDelete = (id: string) => {
    setDatasets((prev) => prev.filter((d) => d.id !== id));
  };

  const handleStatusChange = (id: string, newStatus: DatasetStatus) => {
    setDatasets((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d)),
    );
  };

  return (
    <div className="space-y-4">
      {/* Filter Tabs + Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg border p-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                filter === tab.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            className="rounded-md border border-input bg-background px-2 py-1 text-sm"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <button
            type="button"
            onClick={() => void fetchDatasets()}
            className="mt-2 text-sm font-medium text-destructive underline hover:no-underline"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && sortedDatasets.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <Database className="h-10 w-10 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">
            {filter === "all" ? "No datasets yet" : `No ${filter} datasets`}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-sm">
            {filter === "all"
              ? "Create your first dataset configuration to get started with synthetic data generation."
              : `No datasets with "${filter}" status found. Try a different filter.`}
          </p>
        </div>
      )}

      {!loading && !error && sortedDatasets.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedDatasets.map((dataset) => (
            <DatasetCard
              key={dataset.id}
              dataset={dataset}
              onDelete={() => handleDelete(dataset.id)}
              onStatusChange={(newStatus) =>
                handleStatusChange(dataset.id, newStatus)
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
