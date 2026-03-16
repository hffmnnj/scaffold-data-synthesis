"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, ArrowRight } from "lucide-react";

import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Spinner } from "@/components/ui";
import type { DatasetStatus } from "@/lib/types/dataset";

interface DatasetRecord {
  id: string;
  name: string;
  domain: string;
  status: string;
  targetSize: number;
  format: string;
  _count?: { examples: number };
}

interface DatasetsResponse {
  datasets: DatasetRecord[];
}

export default function ExportPage() {
  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDatasets() {
      try {
        const response = await fetch("/api/datasets?status=complete");
        if (response.ok) {
          const data = (await response.json()) as DatasetsResponse;
          setDatasets(data.datasets ?? []);
        }
      } finally {
        setLoading(false);
      }
    }

    void fetchDatasets();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Export</h2>
        <p className="mt-1 text-muted-foreground">
          Export completed datasets in various fine-tuning formats.
        </p>
      </div>

      {datasets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <Download className="h-10 w-10 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-semibold">
            No complete datasets yet
          </h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-sm">
            Generate a dataset first. Once generation is complete, you can export
            it in JSONL, Alpaca, ShareGPT, CSV, or raw text format.
          </p>
          <Link href="/dashboard/datasets" className="mt-4">
            <Button variant="outline">Go to Datasets</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {datasets.map((dataset) => {
            const status = dataset.status as DatasetStatus;

            return (
              <Card key={dataset.id} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="truncate text-base">
                      {dataset.name}
                    </CardTitle>
                    <Badge variant="success">Complete</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {dataset.domain}
                  </p>
                </CardHeader>
                <CardContent className="flex-1 space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Target</span>
                      <p className="font-medium">
                        {dataset.targetSize.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Format</span>
                      <p className="font-medium uppercase">{dataset.format}</p>
                    </div>
                  </div>

                  <Link href={`/dashboard/datasets/${dataset.id}/export`}>
                    <Button variant="outline" size="sm" className="w-full">
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Export
                      <ArrowRight className="h-3.5 w-3.5 ml-auto" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
