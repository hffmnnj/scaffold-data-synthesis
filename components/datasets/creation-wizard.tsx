"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

import {
  WizardStepDescribe,
  DescribeStepSchema,
  type DescribeStepData,
} from "./wizard-step-describe";
import {
  WizardStepConfigure,
  ConfigureStepSchema,
  type ConfigureStepData,
} from "./wizard-step-configure";
import {
  WizardStepModel,
  ModelStepSchema,
  type ModelStepData,
} from "./wizard-step-model";
import { WizardStepReview } from "./wizard-step-review";

const STEPS = ["Describe", "Configure", "Model", "Review"] as const;

interface WizardFormData {
  describe: DescribeStepData;
  configure: ConfigureStepData;
  model: ModelStepData;
}

interface CreationWizardProps {
  /** Pre-fill data for edit mode */
  initialData?: Partial<WizardFormData>;
  /** Dataset ID when editing */
  datasetId?: string;
}

const DEFAULT_DESCRIBE: DescribeStepData = {
  domain: "",
  taskType: "qa",
};

const DEFAULT_CONFIGURE: ConfigureStepData = {
  name: "",
  targetSize: 0,
  format: "jsonl",
  systemPrompt: undefined,
  maxCostUsd: undefined,
  concurrency: 3,
};

const DEFAULT_MODEL: ModelStepData = {
  providerId: "",
  modelId: "",
};

export function CreationWizard({ initialData, datasetId }: CreationWizardProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [describe, setDescribe] = useState<DescribeStepData>(
    initialData?.describe ?? DEFAULT_DESCRIBE,
  );
  const [configure, setConfigure] = useState<ConfigureStepData>(
    initialData?.configure ?? DEFAULT_CONFIGURE,
  );
  const [model, setModel] = useState<ModelStepData>(
    initialData?.model ?? DEFAULT_MODEL,
  );

  const validateStep = useCallback(
    (stepIndex: number): boolean => {
      let result;

      switch (stepIndex) {
        case 0:
          result = DescribeStepSchema.safeParse(describe);
          break;
        case 1:
          result = ConfigureStepSchema.safeParse(configure);
          break;
        case 2:
          result = ModelStepSchema.safeParse(model);
          break;
        case 3:
          return true; // Review step has no validation
        default:
          return false;
      }

      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of result.error.issues) {
          const key = issue.path.join(".");
          if (!fieldErrors[key]) {
            fieldErrors[key] = issue.message;
          }
        }
        setErrors(fieldErrors);
        return false;
      }

      setErrors({});
      return true;
    },
    [describe, configure, model],
  );

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const handleBack = () => {
    setErrors({});
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const buildPayload = () => ({
    name: configure.name,
    domain: describe.domain,
    taskType: describe.taskType,
    format: configure.format,
    targetSize: configure.targetSize,
    providerId: model.providerId,
    modelId: model.modelId,
    systemPrompt: configure.systemPrompt || undefined,
    maxCostUsd: configure.maxCostUsd || undefined,
    concurrency: configure.concurrency,
  });

  const saveDataset = async (lock: boolean) => {
    setSaving(true);
    try {
      const payload = buildPayload();

      let id = datasetId;

      if (id) {
        // Update existing dataset
        const updateRes = await fetch(`/api/datasets/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!updateRes.ok) {
          const err = (await updateRes.json()) as { error?: string };
          throw new Error(err.error ?? "Failed to update dataset");
        }
      } else {
        // Create new dataset
        const createRes = await fetch("/api/datasets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!createRes.ok) {
          const err = (await createRes.json()) as { error?: string };
          throw new Error(err.error ?? "Failed to create dataset");
        }

        const created = (await createRes.json()) as { dataset: { id: string } };
        id = created.dataset.id;
      }

      if (lock && id) {
        const lockRes = await fetch(`/api/datasets/${id}/lock`, {
          method: "POST",
        });

        if (!lockRes.ok) {
          const err = (await lockRes.json()) as { error?: string };
          toast(err.error ?? "Failed to lock dataset", "warning");
          // Still redirect to datasets list since the draft was saved
          router.push("/dashboard/datasets");
          return;
        }

        toast("Dataset locked and ready for generation", "success");
        router.push("/dashboard/generate");
      } else {
        toast("Dataset saved as draft", "success");
        router.push("/dashboard/datasets");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "An unexpected error occurred";
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress Indicator */}
      <nav aria-label="Wizard progress">
        <ol className="flex items-center gap-2">
          {STEPS.map((label, index) => (
            <li key={label} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  // Allow navigating back to completed steps
                  if (index < step) {
                    setErrors({});
                    setStep(index);
                  }
                }}
                disabled={index > step}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  index === step && "bg-primary text-primary-foreground",
                  index < step && "bg-secondary text-secondary-foreground cursor-pointer hover:bg-secondary/80",
                  index > step && "text-muted-foreground cursor-not-allowed",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                    index === step && "bg-primary-foreground text-primary",
                    index < step && "bg-secondary-foreground/20 text-secondary-foreground",
                    index > step && "bg-muted text-muted-foreground",
                  )}
                >
                  {index < step ? "\u2713" : index + 1}
                </span>
                <span className="hidden sm:inline">{label}</span>
              </button>
              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    "h-px w-8",
                    index < step ? "bg-primary" : "bg-border",
                  )}
                />
              )}
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-muted-foreground">
          Step {step + 1} of {STEPS.length}
        </p>
      </nav>

      {/* Step Content */}
      <div className="min-h-[400px]">
        {step === 0 && (
          <WizardStepDescribe
            data={describe}
            onChange={setDescribe}
            errors={errors}
          />
        )}
        {step === 1 && (
          <WizardStepConfigure
            data={configure}
            onChange={setConfigure}
            errors={errors}
            domainDescription={describe.domain}
          />
        )}
        {step === 2 && (
          <WizardStepModel
            data={model}
            onChange={setModel}
            errors={errors}
          />
        )}
        {step === 3 && (
          <WizardStepReview
            datasetId={datasetId}
            describe={describe}
            configure={configure}
            model={model}
            saving={saving}
            onSaveDraft={() => void saveDataset(false)}
            onLockAndGenerate={() => void saveDataset(true)}
          />
        )}
      </div>

      {/* Navigation */}
      {step < 3 && (
        <div className="flex justify-between border-t pt-4">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={step === 0}
          >
            Back
          </Button>
          <Button onClick={handleNext}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
