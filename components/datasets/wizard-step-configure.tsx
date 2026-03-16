"use client";

import { useEffect } from "react";
import { z } from "zod";

import { Input, Select } from "@/components/ui";
import type { ExportFormat } from "@/lib/types/dataset";

const FORMAT_OPTIONS: Array<{ value: ExportFormat; label: string }> = [
  { value: "jsonl", label: "JSONL (OpenAI Chat) — Recommended" },
  { value: "alpaca", label: "Alpaca JSON" },
  { value: "sharegpt", label: "ShareGPT" },
  { value: "csv", label: "CSV" },
  { value: "text", label: "Raw Text" },
];

const ConfigureStepSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  targetSize: z.number().int().min(10, "Minimum 10 examples").max(100000, "Maximum 100,000 examples"),
  format: z.enum(["jsonl", "alpaca", "sharegpt", "csv", "text"]),
  systemPrompt: z.string().max(4000).optional().or(z.literal("")),
  maxCostUsd: z.number().positive("Must be a positive number").optional().or(z.literal(0).transform(() => undefined)),
  concurrency: z.number().int().min(1).max(10),
});

export type ConfigureStepData = z.infer<typeof ConfigureStepSchema>;

interface WizardStepConfigureProps {
  data: ConfigureStepData;
  onChange: (data: ConfigureStepData) => void;
  errors: Record<string, string>;
  domainDescription: string;
}

export { ConfigureStepSchema };

function suggestName(domain: string): string {
  if (!domain || domain.length < 10) return "";
  const words = domain
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 4)
    .map((w) => w.toLowerCase());
  return words.join("-") + "-dataset";
}

export function WizardStepConfigure({
  data,
  onChange,
  errors,
  domainDescription,
}: WizardStepConfigureProps) {
  // Auto-suggest name from domain description if name is empty
  useEffect(() => {
    if (!data.name) {
      const suggested = suggestName(domainDescription);
      if (suggested) {
        onChange({ ...data, name: suggested });
      }
    }
    // Only run when domainDescription changes, not on every data change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domainDescription]);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Configure Dataset</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Set the output format, size, and generation parameters.
        </p>
      </div>

      <Input
        label="Dataset Name"
        value={data.name}
        onChange={(e) => onChange({ ...data, name: e.target.value })}
        placeholder="my-dataset"
        error={errors.name}
      />

      <Input
        label="Target Size"
        type="number"
        value={data.targetSize === 0 ? "" : String(data.targetSize)}
        onChange={(e) => {
          const val = e.target.value === "" ? 0 : parseInt(e.target.value, 10);
          onChange({ ...data, targetSize: isNaN(val) ? 0 : val });
        }}
        placeholder="1000"
        hint="How many examples to generate? (10 – 100,000)"
        error={errors.targetSize}
      />

      <Select
        label="Output Format"
        options={FORMAT_OPTIONS}
        value={data.format}
        onChange={(e) => onChange({ ...data, format: e.target.value as ExportFormat })}
        error={errors.format}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="systemPrompt"
          className="text-sm font-medium leading-none"
        >
          System Prompt{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <textarea
          id="systemPrompt"
          value={data.systemPrompt ?? ""}
          onChange={(e) => onChange({ ...data, systemPrompt: e.target.value || undefined })}
          placeholder="Optional system prompt to guide generation style and tone..."
          rows={3}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        />
        {errors.systemPrompt && (
          <p className="text-xs text-destructive" role="alert">
            {errors.systemPrompt}
          </p>
        )}
      </div>

      <Input
        label="Max Cost Limit (USD)"
        type="number"
        value={data.maxCostUsd ? String(data.maxCostUsd) : ""}
        onChange={(e) => {
          const val = e.target.value === "" ? undefined : parseFloat(e.target.value);
          onChange({ ...data, maxCostUsd: val && !isNaN(val) ? val : undefined });
        }}
        placeholder="10.00"
        hint="Optional — stop generation if estimated cost exceeds this limit"
        error={errors.maxCostUsd}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="concurrency"
          className="text-sm font-medium leading-none"
        >
          Concurrency: {data.concurrency}
        </label>
        <input
          id="concurrency"
          type="range"
          min={1}
          max={10}
          value={data.concurrency}
          onChange={(e) => onChange({ ...data, concurrency: parseInt(e.target.value, 10) })}
          className="w-full accent-primary"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>1 (slower, less load)</span>
          <span>10 (faster, more load)</span>
        </div>
      </div>
    </div>
  );
}
