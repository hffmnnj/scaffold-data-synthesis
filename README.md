# Scaffold — Synthetic Data Generation Harness

Generate high-quality synthetic datasets for fine-tuning AI models. Connect to Claude, GPT-4, or local LLMs (Ollama, LM Studio, vLLM) — then describe your task, lock your config, and let Scaffold do the rest.

## Features

- **Multi-provider support** — Anthropic Claude, OpenAI GPT-4/o1, Ollama, LM Studio, vLLM
- **Secure credential storage** — OS keychain (keytar) with AES-256 encrypted file fallback
- **Concurrent generation** — 1–10 parallel requests with automatic rate-limit handling
- **Export formats** — JSONL (OpenAI Chat), Alpaca JSON, ShareGPT, CSV, raw text
- **Resume support** — Pause and resume large generation jobs
- **Local-first** — Runs entirely on your machine, works offline with local LLMs

## Quick Start

### Prerequisites

- Node.js 18 or later
- npm

### Installation

```bash
git clone https://github.com/hffmnnj/scaffold-data-synthesis.git
cd scaffold-data-synthesis
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

On first launch, a setup wizard will guide you through connecting your first provider.

## Usage

1. **Connect a provider** — Go to Providers and add your API key (Anthropic, OpenAI) or detect your local LLM (Ollama, LM Studio)
2. **Create a dataset** — Click "New Dataset" and fill in the wizard:
   - Describe your domain (e.g., "Customer support conversations")
   - Choose your task type (Q&A, classification, code generation, etc.)
   - Pick output format and target size
   - Select your model
3. **Lock & Generate** — Lock the configuration and start generation
4. **Review & Export** — Preview examples, remove duplicates, regenerate bad entries, then export

## Supported Export Formats

| Format | Description | Compatible With |
|--------|-------------|-----------------|
| JSONL (OpenAI Chat) | One conversation per line | OpenAI fine-tuning, Axolotl, Unsloth |
| Alpaca JSON | instruction/input/output array | LLaMA-Factory, Alpaca-LoRA |
| ShareGPT | human/gpt conversation pairs | ShareGPT-style training |
| CSV | Spreadsheet format | Any tool |
| Raw Text | Plain text blocks | Custom processing |

## Provider Setup

### Anthropic (Claude)

1. Get your API key from [console.anthropic.com](https://console.anthropic.com)
2. Go to Providers → Anthropic → Enter API Key

### OpenAI (GPT-4, o1)

1. Get your API key from [platform.openai.com](https://platform.openai.com)
2. Go to Providers → OpenAI → Enter API Key

### Ollama (Local)

1. Install [Ollama](https://ollama.ai) and pull a model: `ollama pull llama3.2`
2. Go to Providers → Click "Detect Local Providers"

### LM Studio (Local)

1. Install [LM Studio](https://lmstudio.ai) and start the local server
2. Go to Providers → Click "Detect Local Providers"

### vLLM (Custom)

1. Start your vLLM server
2. Go to Providers → vLLM → Enter your base URL

## Security

API keys and tokens are stored using your OS keychain (via `node-keytar`). If keytar is unavailable, an AES-256-GCM encrypted file is used as fallback. Keys are never logged or stored in plain text.

## Development

```bash
npm run dev     # Start dev server
npm test        # Run tests
npx tsc --noEmit  # Type check
```

## Project Structure

```
scaffold-data-synthesis/
├── app/                    # Next.js App Router pages and API routes
│   ├── api/                # REST API endpoints
│   └── dashboard/          # Dashboard pages
├── components/             # React components
│   ├── datasets/           # Dataset wizard, list, preview
│   ├── generation/         # Progress bar, job history
│   ├── layout/             # Sidebar, header, content shell
│   ├── providers/          # Provider connection cards
│   ├── setup/              # First-launch wizard
│   └── ui/                 # Base UI components (Button, Card, etc.)
├── lib/                    # Core business logic
│   ├── auth/               # OAuth PKCE utilities
│   ├── db/                 # Prisma client and CRUD helpers
│   ├── export/             # Format exporters (JSONL, Alpaca, etc.)
│   ├── generation/         # Generation engine, adapters, prompts
│   ├── hooks/              # React hooks
│   ├── providers/          # Provider adapters and auto-detection
│   ├── schemas/            # Zod validation schemas
│   ├── setup/              # First-launch detection
│   ├── storage/            # Encrypted token storage
│   └── types/              # TypeScript domain types
├── prisma/                 # Database schema and migrations
└── scripts/                # Setup and utility scripts
```

## License

MIT
