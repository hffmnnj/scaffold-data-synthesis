'use client'

import { useEffect, useState } from 'react'

import { Badge } from '@/components/ui'

interface CostEstimateBreakdown {
  inputTokens: number
  outputTokens: number
  pricePerMTokenInput: number
  pricePerMTokenOutput: number
}

interface CostEstimatePayload {
  estimatedTotalUsd: number
  estimatedTokensPerExample: number
  currency: string
  isFree: boolean
  breakdown: CostEstimateBreakdown
}

interface CostEstimateProps {
  datasetId?: string
}

export function CostEstimate({ datasetId }: CostEstimateProps) {
  const [estimate, setEstimate] = useState<CostEstimatePayload | null>(null)
  const [loading, setLoading] = useState(Boolean(datasetId))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!datasetId) {
      setLoading(false)
      setEstimate(null)
      return
    }

    let cancelled = false

    async function fetchEstimate() {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/generate/${datasetId}/estimate`, {
          cache: 'no-store',
        })

        if (!response.ok) {
          const payload = (await response.json()) as { error?: string }
          throw new Error(payload.error ?? 'Failed to load cost estimate')
        }

        const payload = (await response.json()) as { estimate: CostEstimatePayload }
        if (!cancelled) {
          setEstimate(payload.estimate)
        }
      } catch (fetchError) {
        if (!cancelled) {
          const message =
            fetchError instanceof Error
              ? fetchError.message
              : 'Failed to load cost estimate'
          setError(message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchEstimate()

    return () => {
      cancelled = true
    }
  }, [datasetId])

  if (!datasetId) {
    return (
      <div className="rounded-lg border border-dashed p-4">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">Estimate</Badge>
          <span className="text-sm text-muted-foreground">
            Save the dataset first to calculate estimated cost.
          </span>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-dashed p-4">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">Estimate</Badge>
          <span className="text-sm text-muted-foreground">Calculating cost...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
        <div className="flex items-center gap-2">
          <Badge variant="destructive">Estimate unavailable</Badge>
          <span className="text-sm text-destructive">{error}</span>
        </div>
      </div>
    )
  }

  if (!estimate) {
    return null
  }

  if (estimate.isFree) {
    return (
      <div className="rounded-lg border border-dashed p-4">
        <div className="flex items-center gap-2">
          <Badge variant="success">Estimate</Badge>
          <span className="text-sm font-medium">Free (local provider)</span>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-dashed p-4 space-y-2">
      <div className="flex items-center gap-2">
        <Badge variant="secondary">Estimate</Badge>
        <span className="text-sm font-medium">
          {estimate.currency} ${estimate.estimatedTotalUsd.toFixed(2)}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        ~{estimate.estimatedTokensPerExample.toLocaleString()} tokens/example
      </p>
      <p className="text-xs text-muted-foreground">
        Input: ${estimate.breakdown.pricePerMTokenInput}/MTok, Output: $
        {estimate.breakdown.pricePerMTokenOutput}/MTok
      </p>
    </div>
  )
}
