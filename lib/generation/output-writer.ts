import { batchCreateExamples, createExample } from '@/lib/db/examples'
import type { ExampleStatus } from '@/lib/types/example'

import type { GenerationResult } from './adapter-interface'
import { parseOutput } from './output-parser'
import { validateOutput } from './output-validator'

export class OutputWriter {
  constructor(
    private readonly datasetId: string,
    private readonly jobId: string,
  ) {}

  async write(result: GenerationResult): Promise<{ id: string; status: ExampleStatus }> {
    const parsed = parseOutput(result.output)
    const validation = parsed ? validateOutput(parsed) : { valid: false, reason: 'Failed to parse output' }
    const status: ExampleStatus = validation.valid ? 'valid' : 'invalid'

    const metadata = {
      generationSuccess: result.success,
      error: result.error,
      validationReason: validation.reason,
    }

    const example = await createExample({
      jobId: this.jobId,
      datasetId: this.datasetId,
      input: parsed?.instruction || result.input,
      output: parsed?.output || result.output,
      status,
      tokensUsed: result.tokensUsed,
      costUsd: result.costUsd,
      metadata: JSON.stringify(metadata),
    })

    return { id: example.id, status }
  }

  async batchWrite(results: GenerationResult[]): Promise<number> {
    if (results.length === 0) {
      return 0
    }

    const prepared = results.map((result) => {
      const parsed = parseOutput(result.output)
      const validation = parsed ? validateOutput(parsed) : { valid: false }
      const status: ExampleStatus = validation.valid ? 'valid' : 'invalid'

      return {
        jobId: this.jobId,
        datasetId: this.datasetId,
        input: parsed?.instruction || result.input,
        output: parsed?.output || result.output,
        status,
        tokensUsed: result.tokensUsed,
        costUsd: result.costUsd,
        metadata: JSON.stringify({ generationSuccess: result.success, error: result.error }),
      }
    })

    return batchCreateExamples(prepared)
  }
}
