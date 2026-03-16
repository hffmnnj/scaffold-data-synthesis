import { Download } from 'lucide-react'

export default function ExportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Export</h2>
        <p className="mt-1 text-muted-foreground">
          Export completed datasets in various fine-tuning formats.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
        <Download className="h-10 w-10 text-muted-foreground/50" />
        <h3 className="mt-4 text-lg font-semibold">No datasets to export</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          Export options will be available here once you have completed datasets.
          Supported formats: JSONL, Alpaca, ShareGPT, CSV, and raw text.
        </p>
      </div>
    </div>
  )
}
