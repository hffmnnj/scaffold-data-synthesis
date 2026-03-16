"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";

import { Badge, Button, Spinner } from "@/components/ui";
import { PreviewTable } from "@/components/datasets/preview-table";
import { DedupButton } from "@/components/datasets/dedup-button";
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

export default function PreviewPage() {
  const params = useParams<{ id: string }>();
  const datasetId = params.id;

  const [dataset, setDataset] = useState<DatasetRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function fetchDataset() {
      try {
        const response = await fetch(`/api/datasets/${datasetId}`);
        if (response.ok) {
          const data = (await response.json()) as { dataset: DatasetRecord };
          setDataset(data.dataset);
        }
      } finally {
        setLoading(false);
      }
    }

    void fetchDataset();
  }, [datasetId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <p className="text-lg text-muted-foreground">Dataset not found</p>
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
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

        <div className="flex items-center gap-2 ml-8 sm:ml-0">
          <DedupButton
            datasetId={datasetId}
            onComplete={() => setRefreshKey((k) => k + 1)}
          />
          {status === "complete" && (
            <Link href={`/dashboard/datasets/${datasetId}/export`}>
              <Button variant="outline" size="sm">
                <Download className="h-3.5 w-3.5 mr-1" />
                Export
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Preview Table */}
      <PreviewTable key={refreshKey} datasetId={datasetId} />
    </div>
  );
}
