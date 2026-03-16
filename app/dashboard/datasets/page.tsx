import { Database } from 'lucide-react'

export default function DatasetsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Datasets</h2>
        <p className="mt-1 text-muted-foreground">
          Create and manage synthetic dataset configurations.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
        <Database className="h-10 w-10 text-muted-foreground/50" />
        <h3 className="mt-4 text-lg font-semibold">No datasets yet</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          Dataset creation and management will be available here. Connect a provider
          first, then create your first dataset configuration.
        </p>
      </div>
    </div>
  )
}
