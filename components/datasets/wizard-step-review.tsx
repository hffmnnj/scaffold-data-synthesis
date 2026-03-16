"use client";

import { Badge } from "@/components/ui";
import type { DescribeStepData } from "./wizard-step-describe";
import type { ConfigureStepData } from "./wizard-step-configure";
import type { ModelStepData } from "./wizard-step-model";

const TASK_TYPE_LABELS: Record<string, string> = {
  classification: "Classification",
  qa: "Q&A (Question and Answer)",
  summarization: "Summarization",
  "code-generation": "Code Generation",
  conversation: "Conversation",
  custom: "Custom",
};

const FORMAT_LABELS: Record<string, string> = {
  jsonl: "JSONL (OpenAI Chat)",
  alpaca: "Alpaca JSON",
  sharegpt: "ShareGPT",
  csv: "CSV",
  text: "Raw Text",
};

interface WizardStepReviewProps {
  describe: DescribeStepData;
  configure: ConfigureStepData;
  model: ModelStepData;
  saving: boolean;
  onSaveDraft: () => void;
  onLockAndGenerate: () => void;
}

export function WizardStepReview({
  describe,
  configure,
  model,
  saving,
  onSaveDraft,
  onLockAndGenerate,
}: WizardStepReviewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Review Configuration</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Review your dataset settings before saving. You can save as a draft to edit later,
          or lock the configuration and start generating.
        </p>
      </div>

      <div className="space-y-4">
        {/* Dataset Identity */}
        <div className="rounded-lg border p-4 space-y-3">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Dataset
          </h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Name</span>
              <p className="font-medium">{configure.name}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Task Type</span>
              <p className="font-medium">
                {TASK_TYPE_LABELS[describe.taskType] ?? describe.taskType}
              </p>
            </div>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">Domain Description</span>
            <p className="mt-1 font-medium line-clamp-3">{describe.domain}</p>
          </div>
        </div>

        {/* Generation Settings */}
        <div className="rounded-lg border p-4 space-y-3">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Generation Settings
          </h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Target Size</span>
              <p className="font-medium">{configure.targetSize.toLocaleString()} examples</p>
            </div>
            <div>
              <span className="text-muted-foreground">Output Format</span>
              <p className="font-medium">
                {FORMAT_LABELS[configure.format] ?? configure.format}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Concurrency</span>
              <p className="font-medium">{configure.concurrency} parallel requests</p>
            </div>
            <div>
              <span className="text-muted-foreground">Max Cost</span>
              <p className="font-medium">
                {configure.maxCostUsd
                  ? `$${configure.maxCostUsd.toFixed(2)}`
                  : "No limit"}
              </p>
            </div>
          </div>
          {configure.systemPrompt && (
            <div className="text-sm">
              <span className="text-muted-foreground">System Prompt</span>
              <p className="mt-1 font-medium line-clamp-2">{configure.systemPrompt}</p>
            </div>
          )}
        </div>

        {/* Model */}
        <div className="rounded-lg border p-4 space-y-3">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Model
          </h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Provider</span>
              <p className="font-medium">{model.providerId}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Model</span>
              <p className="font-medium">{model.modelId}</p>
            </div>
          </div>
        </div>

        {/* Cost Estimate */}
        <div className="rounded-lg border border-dashed p-4">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Estimate</Badge>
            <span className="text-sm text-muted-foreground">
              Estimated cost: calculating...
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Cost estimation will be available after generation begins.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onSaveDraft}
          disabled={saving}
          className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors disabled:pointer-events-none disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save as Draft"}
        </button>
        <button
          type="button"
          onClick={onLockAndGenerate}
          disabled={saving}
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors disabled:pointer-events-none disabled:opacity-50"
        >
          {saving ? "Saving..." : "Lock & Generate"}
        </button>
      </div>
    </div>
  );
}
