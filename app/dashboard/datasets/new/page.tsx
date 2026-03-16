import { CreationWizard } from "@/components/datasets/creation-wizard";

export default function NewDatasetPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Create Dataset</h2>
        <p className="mt-1 text-muted-foreground">
          Configure a new synthetic dataset for fine-tuning.
        </p>
      </div>

      <CreationWizard />
    </div>
  );
}
