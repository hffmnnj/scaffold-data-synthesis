"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Badge, Button, Spinner } from "@/components/ui";
import { ExportPanel } from "@/components/datasets/export-panel";
import type { DatasetStatus } from "@/lib/types/dataset";

const STATUS_BADGE: Record<
  DatasetStatus,
  { label: string; variant: "default" | "secondary" | "success" | "warning" }
> = {
  draft: { label: "Draft", variant: "secondary" },
  locked: { label: "Locked", variant: "default" },
  generating: { label: "Generating", variant: "warning" },
  complete: { label: "Complete", variant: "success" },
};

interface DatasetRecord {
  id: string;
  name: string;
  domain: string;
  status: string;
  targetSize: number;
}

interface ExampleCountResponse {
  count: number;
}

export default function DatasetExportPage() {
  const params = useParams<{ id: string }>();
  const datasetId = params.id;

  const [dataset, setDataset] = useState<DatasetRecord | null>(null);
  const [exampleCount, setExampleCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [datasetRes, countRes] = await Promise.all([
          fetch(`/api/datasets/${datasetId}`),
          fetch(`/api/datasets/${datasetId}/examples?page=1&limit=1`),
        ]);

        if (!datasetRes.ok) {
          setError("Dataset not found");
          return;
        }

        const datasetData = (await datasetRes.json()) as { dataset: DatasetRecord };
        setDataset(datasetData.dataset);

        if (datasetData.dataset.status !== "complete") {
          setError("This dataset is not complete and cannot be exported.");
          return;
        }

        if (countRes.ok) {
          const countData = (await countRes.json()) as { total?: number };
          setExampleCount(countData.total ?? 0);
        }
      } catch {
        setError("Failed to load dataset");
      } finally {
        setLoading(false);
      }
    }

    void fetchData();
  }, [datasetId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !dataset) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <p className="text-lg text-muted-foreground">{error ?? "Dataset not found"}</p>
        <Link href="/dashboard/datasets">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Datasets
          </Button>
        </Link>
      </div>
    );
  }

  const status = dataset.status as DatasetStatus;
  const badge = STATUS_BADGE[status] ?? STATUS_BADGE.draft;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/datasets"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-2xl font-bold">{dataset.name}</h1>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <p className="text-sm text-muted-foreground ml-8">
          {dataset.domain}
        </p>
      </div>

      {/* Export Panel */}
      <ExportPanel
        datasetId={datasetId}
        datasetName={dataset.name}
        exampleCount={exampleCount}
      />
    </div>
  );
}
