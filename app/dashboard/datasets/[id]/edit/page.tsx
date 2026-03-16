"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { Spinner } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { CreationWizard } from "@/components/datasets/creation-wizard";
import type { DatasetStatus, TaskType, ExportFormat } from "@/lib/types/dataset";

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
  systemPrompt?: string | null;
  maxCostUsd?: number | null;
  concurrency: number;
}

export default function EditDatasetPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [dataset, setDataset] = useState<DatasetRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDataset = async () => {
      try {
        const response = await fetch(`/api/datasets/${params.id}`);
        if (!response.ok) {
          toast("Dataset not found", "error");
          router.push("/dashboard/datasets");
          return;
        }

        const payload = (await response.json()) as { dataset: DatasetRecord };
        const ds = payload.dataset;

        // Only draft datasets can be edited
        if ((ds.status as DatasetStatus) !== "draft") {
          toast("Only draft datasets can be edited", "warning");
          router.push("/dashboard/datasets");
          return;
        }

        setDataset(ds);
      } catch {
        toast("Failed to load dataset", "error");
        router.push("/dashboard/datasets");
      } finally {
        setLoading(false);
      }
    };

    void fetchDataset();
  }, [params.id, router, toast]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!dataset) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Edit Dataset</h2>
        <p className="mt-1 text-muted-foreground">
          Update the configuration for &ldquo;{dataset.name}&rdquo;.
        </p>
      </div>

      <CreationWizard
        datasetId={dataset.id}
        initialData={{
          describe: {
            domain: dataset.domain,
            taskType: dataset.taskType as TaskType,
          },
          configure: {
            name: dataset.name,
            targetSize: dataset.targetSize,
            format: dataset.format as ExportFormat,
            systemPrompt: dataset.systemPrompt ?? undefined,
            maxCostUsd: dataset.maxCostUsd ?? undefined,
            concurrency: dataset.concurrency,
          },
          model: {
            providerId: dataset.providerId,
            modelId: dataset.modelId,
          },
        }}
      />
    </div>
  );
}
