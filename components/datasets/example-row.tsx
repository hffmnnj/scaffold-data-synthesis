"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Badge, TableRow, TableCell } from "@/components/ui";
import type { ExampleStatus } from "@/lib/types/example";

import { DeleteExampleButton } from "./delete-example-button";
import { RegenerateButton } from "./regenerate-button";

const STATUS_BADGE: Record<
  ExampleStatus,
  { label: string; variant: "success" | "destructive" | "warning" }
> = {
  valid: { label: "Valid", variant: "success" },
  invalid: { label: "Invalid", variant: "destructive" },
  duplicate: { label: "Duplicate", variant: "warning" },
};

interface ExampleRecord {
  id: string;
  input: string;
  output: string;
  status: string;
}

interface ExampleRowProps {
  example: ExampleRecord;
  index: number;
  datasetId: string;
  selected: boolean;
  onSelect: (id: string, selected: boolean) => void;
  onDeleted: () => void;
  onRegenerated: () => void;
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}

export function ExampleRow({
  example,
  index,
  datasetId,
  selected,
  onSelect,
  onDeleted,
  onRegenerated,
}: ExampleRowProps) {
  const [expanded, setExpanded] = useState(false);
  const status = example.status as ExampleStatus;
  const badge = STATUS_BADGE[status] ?? STATUS_BADGE.valid;

  return (
    <>
      <TableRow className={selected ? "bg-muted/30" : undefined}>
        <TableCell className="w-10">
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => onSelect(example.id, e.target.checked)}
            className="h-4 w-4 rounded border-input"
            aria-label={`Select example ${index}`}
          />
        </TableCell>
        <TableCell className="w-12 text-muted-foreground text-xs">
          {index}
        </TableCell>
        <TableCell className="max-w-[300px]">
          <button
            type="button"
            className="flex items-center gap-1 text-left hover:text-primary transition-colors w-full"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="truncate text-sm">
              {truncate(example.input, 80)}
            </span>
          </button>
        </TableCell>
        <TableCell className="max-w-[300px]">
          <span className="text-sm truncate block">
            {truncate(example.output, 80)}
          </span>
        </TableCell>
        <TableCell>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1">
            <RegenerateButton
              exampleId={example.id}
              datasetId={datasetId}
              onRegenerated={onRegenerated}
            />
            <DeleteExampleButton
              exampleId={example.id}
              datasetId={datasetId}
              onDeleted={onDeleted}
            />
          </div>
        </TableCell>
      </TableRow>

      {expanded && (
        <TableRow>
          <TableCell colSpan={6} className="bg-muted/20 p-4">
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Instruction
                </p>
                <p className="text-sm whitespace-pre-wrap break-words">
                  {example.input}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Output
                </p>
                <p className="text-sm whitespace-pre-wrap break-words">
                  {example.output}
                </p>
              </div>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
