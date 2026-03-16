import type { ExportFormat } from "./dataset";
import type { ExampleStatus } from "./example";

export type { ExportFormat } from "./dataset";

export interface ExportOptions {
  format: ExportFormat;
  includeMetadata?: boolean;
  filterStatus?: ExampleStatus[];
}

export interface JsonlMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface JsonlExample {
  messages: JsonlMessage[];
}

export interface AlpacaExample {
  instruction: string;
  input: string;
  output: string;
}

export interface ShareGptConversation {
  from: "human" | "gpt" | "system";
  value: string;
}

export interface ShareGptExample {
  conversations: ShareGptConversation[];
}
