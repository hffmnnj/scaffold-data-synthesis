import { Plug } from 'lucide-react'

export default function ProvidersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Providers</h2>
        <p className="mt-1 text-muted-foreground">
          Connect cloud and local LLM providers to power dataset generation.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
        <Plug className="h-10 w-10 text-muted-foreground/50" />
        <h3 className="mt-4 text-lg font-semibold">No providers connected</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          Provider configuration will be available here. Connect Anthropic, OpenAI,
          Ollama, LM Studio, or vLLM to get started.
        </p>
      </div>
    </div>
  )
}
