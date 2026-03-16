export class CostLimiter {
  constructor(
    private readonly maxCostUsd?: number,
    private readonly maxTokens?: number,
  ) {}

  checkLimit(
    cumulativeCostUsd: number,
    cumulativeTokens: number,
  ): { exceeded: boolean; reason?: string } {
    if (typeof this.maxCostUsd === 'number' && cumulativeCostUsd > this.maxCostUsd) {
      return {
        exceeded: true,
        reason: `Maximum cost exceeded (${cumulativeCostUsd.toFixed(4)} > ${this.maxCostUsd.toFixed(4)})`,
      }
    }

    if (typeof this.maxTokens === 'number' && cumulativeTokens > this.maxTokens) {
      return {
        exceeded: true,
        reason: `Maximum token limit exceeded (${cumulativeTokens} > ${this.maxTokens})`,
      }
    }

    return { exceeded: false }
  }
}
