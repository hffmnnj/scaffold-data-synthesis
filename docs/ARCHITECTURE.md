# Architecture Overview

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Runtime | Node.js 18+ | Server-side JavaScript |
| Language | TypeScript (strict) | Type safety |
| Framework | Next.js 14 (App Router) | Full-stack React framework |
| UI | React 18 + Tailwind CSS | Component library and styling |
| Database | SQLite via Prisma 5 | Local persistence (WAL mode) |
| Validation | Zod | Runtime schema validation |
| Token Storage | node-keytar / AES-256 fallback | Secure credential management |
| Testing | Jest + ts-jest | Unit and integration tests |

## Database Schema

```
Provider (1) ──── (*) Dataset (1) ──── (*) GenerationJob
                       │                       │
                       └──── (*) Example ──────┘
```

### Models

- **Provider** — Connected LLM providers (Anthropic, OpenAI, Ollama, LM Studio, vLLM)
- **Dataset** — Configuration for a synthetic dataset (domain, task type, format, size, model)
- **GenerationJob** — A generation run with progress tracking and checkpoint support
- **Example** — Individual generated input/output pairs with validation status
- **Config** — Key-value store for app-level settings

SQLite runs in WAL (Write-Ahead Logging) mode for concurrent read/write during generation.

## Provider Adapter Pattern

All LLM providers implement a unified `ProviderAdapter` interface:

```typescript
interface ProviderAdapter {
  generate(prompt: string, options: GenerateOptions): Promise<GenerationResult>
  listModels(): Promise<ModelInfo[]>
  testConnection(): Promise<boolean>
}
```

Concrete adapters:
- `AnthropicAdapter` — Anthropic Messages API
- `OpenAIAdapter` — OpenAI Chat Completions API
- `LocalLLMAdapter` — OpenAI-compatible API (Ollama, LM Studio, vLLM)

The `AdapterFactory` resolves the correct adapter based on provider type and retrieves credentials from the token storage layer.

## Generation Pipeline Flow

```
Dataset Config (locked)
       │
       ▼
  PromptBuilder ──── constructs system + user prompts
       │
       ▼
  GenerationEngine ──── orchestrates concurrent generation
       │
       ├── Semaphore (1-10 parallel requests)
       ├── RetryHandler (exponential backoff + jitter)
       ├── RateLimiter (per-provider tracking)
       └── CostLimiter (hard limits on tokens/cost)
       │
       ▼
  OutputParser ──── extracts structured data from LLM response
       │
       ▼
  OutputValidator ──── validates against expected schema
       │
       ▼
  OutputWriter ──── incremental write to SQLite (no memory accumulation)
       │
       ▼
  ProgressTracker ──── SSE streaming to UI
```

## Security Model

### Credential Storage

1. **Primary**: OS keychain via `node-keytar` (macOS Keychain, Windows Credential Vault, Linux Secret Service)
2. **Fallback**: AES-256-GCM encrypted file with key derived from machine identifier

### Invariants

- API keys and tokens are never logged to console or files
- Keys are never displayed in full in the UI (masked input)
- Encrypted file storage uses authenticated encryption (GCM) to prevent tampering
- Token storage interface enforces get/set/delete/list operations only

### Disk Space Safety

Before starting generation, the system checks available disk space:
- **Critical** (< 100 MB): Generation blocked with 507 error
- **Low** (< 500 MB): Warning included in response
- **OK**: Normal operation

## Export Pipeline

Each export format implements a streaming exporter that reads examples from SQLite in batches and writes to a `ReadableStream`, avoiding memory accumulation for large datasets:

- **JSONL** — OpenAI Chat format (`{"messages": [...]}`)
- **Alpaca** — `[{"instruction": ..., "input": ..., "output": ...}]`
- **ShareGPT** — `{"conversations": [{"from": "human", ...}, {"from": "gpt", ...}]}`
- **CSV** — Standard comma-separated values
- **Raw Text** — Plain text blocks with separator
