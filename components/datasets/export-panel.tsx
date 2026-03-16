"use client";

import { useState } from "react";
import { Download, Eye, FileText, FileJson, MessageSquare, Table2, AlignLeft } from "lucide-react";

import { Badge, Button, Card, CardContent, Spinner } from "@/components/ui";
import { ExportPreview } from "./export-preview";
import type { ExportFormat } from "@/lib/types/export";

interface FormatOption {
  value: ExportFormat;
  label: string;
  description: string;
  icon: React.ReactNode;
  recommended?: boolean;
}

const FORMAT_OPTIONS: FormatOption[] = [
  {
    value: "jsonl",
    label: "JSONL (OpenAI Chat)",
    description: "For OpenAI fine-tuning, Axolotl, Unsloth",
    icon: <FileJson className="h-5 w-5" />,
    recommended: true,
  },
  {
    value: "alpaca",
    label: "Alpaca JSON",
    description: "For Alpaca-format fine-tuning, LLaMA-Factory",
    icon: <FileText className="h-5 w-5" />,
  },
  {
    value: "sharegpt",
    label: "ShareGPT",
    description: "For ShareGPT-format fine-tuning",
    icon: <MessageSquare className="h-5 w-5" />,
  },
  {
    value: "csv",
    label: "CSV",
    description: "Spreadsheet format, universal compatibility",
    icon: <Table2 className="h-5 w-5" />,
  },
  {
    value: "text",
    label: "Raw Text",
    description: "Plain text blocks, for custom processing",
    icon: <AlignLeft className="h-5 w-5" />,
  },
];

interface ExportPanelProps {
  datasetId: string;
  datasetName: string;
  exampleCount: number;
}

export function ExportPanel({
  datasetId,
  datasetName,
  exampleCount,
}: ExportPanelProps) {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>("jsonl");
  const [preview, setPreview] = useState<string | null>(null);
  const [previewFormat, setPreviewFormat] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handlePreview = async () => {
    setLoadingPreview(true);
    setPreview(null);

    try {
      const response = await fetch(
        `/api/datasets/${datasetId}/export/preview?format=${selectedFormat}&limit=5`,
      );

      if (response.ok) {
        const data = (await response.json()) as { preview: string; format: string };
        setPreview(data.preview);
        setPreviewFormat(data.format);
      }
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);

    try {
      const response = await fetch(
        `/api/datasets/${datasetId}/export/${selectedFormat}`,
      );

      if (!response.ok) {
        return;
      }

      const blob = await response.blob();
      const contentDisposition = response.headers.get("Content-Disposition");
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/);
      const filename = filenameMatch?.[1] ?? `${datasetName}.${selectedFormat}`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold">Export Dataset</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {exampleCount.toLocaleString()} examples available for export
        </p>
      </div>

      {/* Format Selection */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FORMAT_OPTIONS.map((option) => {
          const isSelected = selectedFormat === option.value;

          return (
            <Card
              key={option.value}
              className={`cursor-pointer transition-colors ${
                isSelected
                  ? "border-primary ring-1 ring-primary"
                  : "hover:border-muted-foreground/30"
              }`}
              onClick={() => setSelectedFormat(option.value)}
              role="radio"
              aria-checked={isSelected}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedFormat(option.value);
                }
              }}
            >
              <CardContent className="flex items-start gap-3 p-4">
                <div
                  className={`mt-0.5 ${
                    isSelected ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {option.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{option.label}</span>
                    {option.recommended && (
                      <Badge variant="success" className="text-[10px] px-1.5 py-0">
                        Recommended
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {option.description}
                  </p>
                </div>
                <div
                  className={`mt-0.5 h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                    isSelected
                      ? "border-primary"
                      : "border-muted-foreground/40"
                  }`}
                >
                  {isSelected && (
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <Button
          onClick={handleDownload}
          loading={downloading}
          disabled={downloading || exampleCount === 0}
        >
          <Download className="h-4 w-4" />
          Download
        </Button>
        <Button
          variant="outline"
          onClick={handlePreview}
          loading={loadingPreview}
          disabled={loadingPreview || exampleCount === 0}
        >
          <Eye className="h-4 w-4" />
          Preview first 5 lines
        </Button>
      </div>

      {/* Preview */}
      {preview !== null && previewFormat !== null && (
        <ExportPreview content={preview} format={previewFormat} />
      )}
    </div>
  );
}
