"use client";

import Link from "next/link";
import { Eye } from "lucide-react";

import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import type { DatasetStatus } from "@/lib/types/dataset";
import { GenerateButton } from "@/components/generation/generate-button";
import { DatasetActions } from "./dataset-actions";
import { LockButton } from "./lock-button";

const STATUS_BADGE: Record<DatasetStatus, { label: string; variant: "default" | "secondary" | "success" | "warning" | "destructive" | "outline" }> = {
  draft: { label: "Draft", variant: "secondary" },
  locked: { label: "Locked", variant: "default" },
  generating: { label: "Generating", variant: "warning" },
  complete: { label: "Complete", variant: "success" },
};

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

interface DatasetCardProps {
  dataset: DatasetRecord;
  onDelete: () => void;
  onStatusChange: (newStatus: DatasetStatus) => void;
}

export function DatasetCard({ dataset, onDelete, onStatusChange }: DatasetCardProps) {
  const status = dataset.status as DatasetStatus;
  const badge = STATUS_BADGE[status] ?? STATUS_BADGE.draft;

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="space-y-1 min-w-0 flex-1">
          <CardTitle className="truncate">{dataset.name}</CardTitle>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {dataset.domain}
          </p>
        </div>
        <DatasetActions
          datasetId={dataset.id}
          status={status}
          onDelete={onDelete}
          onStatusChange={onStatusChange}
        />
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={badge.variant}>{badge.label}</Badge>
          <Badge variant="outline">{dataset.taskType}</Badge>
          <Badge variant="outline">{dataset.format}</Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-muted-foreground">Target</span>
            <p className="font-medium">{dataset.targetSize.toLocaleString()}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Provider</span>
            <p className="font-medium truncate">
              {dataset.provider?.name ?? "Unknown"}
            </p>
          </div>
        </div>

        <div className="text-xs text-muted-foreground">
          Created {new Date(dataset.createdAt).toLocaleDateString()}
        </div>

        {/* Contextual action buttons */}
        <div className="flex items-center gap-2 pt-1">
          {status === "locked" ? (
            <GenerateButton
              datasetId={dataset.id}
              onStarted={() => onStatusChange("generating")}
            />
          ) : (
            <LockButton
              datasetId={dataset.id}
              status={status}
              onStatusChange={onStatusChange}
            />
          )}
          {(status === "generating" || status === "complete") && (
            <Link href={`/dashboard/datasets/${dataset.id}/preview`}>
              <Button variant="outline" size="sm">
                <Eye className="h-3.5 w-3.5 mr-1" />
                Preview
              </Button>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
