'use client'

import { useState } from 'react'

import { Button } from '@/components/ui'
import { useToast } from '@/components/ui/toast'

interface EstimatePayload {
  estimate: {
    estimatedTotalUsd: number
    isFree: boolean
    currency: string
  }
}

interface GenerateButtonProps {
  datasetId: string
  onStarted?: (jobId: string) => void
  className?: string
}

export function GenerateButton({
  datasetId,
  onStarted,
  className,
}: GenerateButtonProps) {
  const { toast } = useToast()
  const [starting, setStarting] = useState(false)

  const handleStart = async () => {
    setStarting(true)

    try {
      const estimateResponse = await fetch(`/api/generate/${datasetId}/estimate`, {
        cache: 'no-store',
      })

      let confirmMessage = 'Start dataset generation?'

      if (estimateResponse.ok) {
        const estimatePayload = (await estimateResponse.json()) as EstimatePayload
        if (estimatePayload.estimate.isFree) {
          confirmMessage = 'Start dataset generation? Estimated cost: Free.'
        } else {
          confirmMessage = `Start dataset generation? Estimated cost: ${estimatePayload.estimate.currency} $${estimatePayload.estimate.estimatedTotalUsd.toFixed(2)}.`
        }
      }

      const confirmed = window.confirm(confirmMessage)
      if (!confirmed) {
        return
      }

      const response = await fetch(`/api/generate/${datasetId}/start`, {
        method: 'POST',
      })

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string }
        throw new Error(payload.error ?? 'Failed to start generation')
      }

      const payload = (await response.json()) as {
        jobId: string
        status: string
      }

      toast('Generation started', 'success')
      onStarted?.(payload.jobId)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to start generation'
      toast(message, 'error')
    } finally {
      setStarting(false)
    }
  }

  return (
    <Button
      type="button"
      loading={starting}
      onClick={() => void handleStart()}
      className={className}
      size="sm"
    >
      Start Generation
    </Button>
  )
}
