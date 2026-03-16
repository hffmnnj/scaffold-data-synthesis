"use client";

import { useState } from "react";
import { z } from "zod";

import { Select } from "@/components/ui";
import type { TaskType } from "@/lib/types/dataset";

const TASK_TYPE_OPTIONS: Array<{ value: TaskType; label: string }> = [
  { value: "classification", label: "Classification" },
  { value: "qa", label: "Q&A (Question and Answer)" },
  { value: "summarization", label: "Summarization" },
  { value: "code-generation", label: "Code Generation" },
  { value: "conversation", label: "Conversation" },
  { value: "custom", label: "Custom" },
];

const DescribeStepSchema = z.object({
  domain: z.string().min(10, "Description must be at least 10 characters").max(2000),
  taskType: z.enum(["classification", "qa", "summarization", "code-generation", "conversation", "custom"]),
});

export type DescribeStepData = z.infer<typeof DescribeStepSchema>;

interface WizardStepDescribeProps {
  data: DescribeStepData;
  onChange: (data: DescribeStepData) => void;
  errors: Record<string, string>;
}

export { DescribeStepSchema };

export function WizardStepDescribe({ data, onChange, errors }: WizardStepDescribeProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const handleDomainChange = (value: string) => {
    onChange({ ...data, domain: value });
  };

  const handleTaskTypeChange = (value: string) => {
    onChange({ ...data, taskType: value as TaskType });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Describe Your Dataset</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us what kind of data you want to generate. Be specific about the domain and use case.
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="domain"
          className="text-sm font-medium leading-none"
        >
          Domain Description
        </label>
        <textarea
          id="domain"
          value={data.domain}
          onChange={(e) => handleDomainChange(e.target.value)}
          onBlur={() => setTouched((prev) => ({ ...prev, domain: true }))}
          placeholder="Describe what you want to fine-tune your model for. Example: 'Customer support conversations for a SaaS product — handling billing questions, bug reports, and feature requests.'"
          rows={5}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        />
        <div className="flex justify-between">
          {(errors.domain || touched.domain) && errors.domain ? (
            <p className="text-xs text-destructive" role="alert">
              {errors.domain}
            </p>
          ) : (
            <span />
          )}
          <p className="text-xs text-muted-foreground">
            {data.domain.length} / 2000
          </p>
        </div>
      </div>

      <Select
        label="Task Type"
        options={TASK_TYPE_OPTIONS}
        value={data.taskType}
        onChange={(e) => handleTaskTypeChange(e.target.value)}
        error={errors.taskType}
      />
    </div>
  );
}
