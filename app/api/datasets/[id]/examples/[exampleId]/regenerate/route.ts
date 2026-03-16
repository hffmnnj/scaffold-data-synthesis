import { NextResponse } from 'next/server'

import { getDataset } from '@/lib/db/datasets'
import { getExample, updateExample } from '@/lib/db/examples'
import { getAdapter } from '@/lib/generation/adapter-factory'
import { toDatasetConfig } from '@/lib/generation/dataset-config'
import { PromptBuilder } from '@/lib/generation/prompt-builder'
import { parseOutput } from '@/lib/generation/output-parser'
import { validateOutput } from '@/lib/generation/output-validator'
import type { ExampleStatus } from '@/lib/db/examples'

interface RouteContext {
  params: { id: string; exampleId: string }
}

export async function POST(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const dataset = await getDataset(params.id)

    if (!dataset) {
      return NextResponse.json(
        { error: 'Dataset not found' },
        { status: 404 },
      )
    }

    const example = await getExample(params.exampleId)

    if (!example || example.datasetId !== params.id) {
      return NextResponse.json(
        { error: 'Example not found' },
        { status: 404 },
      )
    }

    // Get the provider adapter
    let adapter
    try {
      adapter = await getAdapter(dataset.providerId)
    } catch {
      return NextResponse.json(
        { error: 'Provider not connected or unavailable' },
        { status: 422 },
      )
    }

    // Build a new prompt
    const config = toDatasetConfig(dataset)
    const promptBuilder = new PromptBuilder(config)
    const systemPrompt = promptBuilder.buildSystemPrompt()
    const userPrompt = promptBuilder.buildUserPrompt(
      Math.floor(Math.random() * 100),
    )

    // Generate new output
    const result = await adapter.generate(userPrompt, {
      model: dataset.modelId,
      systemPrompt,
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error ?? 'Generation failed' },
        { status: 502 },
      )
    }

    // Parse and validate the new output
    const parsed = parseOutput(result.output)
    const validation = parsed
      ? validateOutput(parsed)
      : { valid: false, reason: 'Failed to parse output' }

    const status: ExampleStatus = validation.valid ? 'valid' : 'invalid'

    const metadata = JSON.stringify({
      regenerated: true,
      regeneratedAt: new Date().toISOString(),
      generationSuccess: result.success,
      validationReason: validation.reason,
    })

    // Update the example with new content
    const updated = await updateExample(params.exampleId, {
      input: parsed?.instruction ?? result.input,
      output: parsed?.output ?? result.output,
      status,
      metadata,
    })

    return NextResponse.json({ example: updated })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to regenerate example'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
