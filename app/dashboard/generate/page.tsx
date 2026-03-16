import { Play } from 'lucide-react'

export default function GeneratePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Generate</h2>
        <p className="mt-1 text-muted-foreground">
          Monitor and manage dataset generation jobs.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
        <Play className="h-10 w-10 text-muted-foreground/50" />
        <h3 className="mt-4 text-lg font-semibold">No generation jobs</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          Generation job history and progress tracking will appear here.
          Create and lock a dataset configuration to start generating.
        </p>
      </div>
    </div>
  )
}
