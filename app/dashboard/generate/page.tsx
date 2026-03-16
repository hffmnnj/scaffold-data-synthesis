import { JobHistory } from '@/components/generation/job-history'

export default function GeneratePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Generate</h2>
        <p className="mt-1 text-muted-foreground">
          Monitor and manage dataset generation jobs.
        </p>
      </div>

      <JobHistory />
    </div>
  )
}
