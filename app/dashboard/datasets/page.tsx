import Link from "next/link";
import { Plus } from "lucide-react";

import { DatasetList } from "@/components/datasets/dataset-list";

export default function DatasetsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Datasets</h2>
          <p className="mt-1 text-muted-foreground">
            Create and manage synthetic dataset configurations.
          </p>
        </div>
        <Link
          href="/dashboard/datasets/new"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Dataset
        </Link>
      </div>

      <DatasetList />
    </div>
  );
}
