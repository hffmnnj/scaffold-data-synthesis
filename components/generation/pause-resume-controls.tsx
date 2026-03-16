'use client'

import { useState } from 'react'

import { Button } from '@/components/ui'
import { useToast } from '@/components/ui/toast'
import type { JobStatus } from '@/lib/types/generation'

interface PauseResumeControlsProps {
  datasetId: string
  jobStatus: JobStatus
  onStatusChange: () => void
}

type ActionType = 'pause' | 'resume' | 'stop' | null

export function PauseResumeControls({
  datasetId,
  jobStatus,
  onStatusChange,
}: PauseResumeControlsProps) {
  const { toast } = useToast()
  const [action, setAction] = useState<ActionType>(null)

  const callEndpoint = async (
    endpoint: 'pause' | 'resume' | 'stop',
    successMessage: string,
  ) => {
    setAction(endpoint)

    try {
      const response = await fetch(`/api/generate/${datasetId}/${endpoint}`, {
        method: 'POST',
      })

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string }
        throw new Error(payload.error ?? 'Request failed')
      }

      toast(successMessage, 'success')
      onStatusChange()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Request failed'
      toast(message, 'error')
    } finally {
      setAction(null)
    }
  }

  const handleStop = async () => {
    const confirmed = window.confirm(
      'Stop this generation job permanently? In-flight work will stop and the job will remain paused.',
    )

    if (!confirmed) {
      return
    }

    await callEndpoint('stop', 'Generation stopped')
  }

  return (
    <div className="flex flex-wrap gap-2">
      {jobStatus === 'running' ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={action === 'pause'}
          onClick={() => void callEndpoint('pause', 'Generation paused')}
        >
          Pause
        </Button>
      ) : null}

      {jobStatus === 'paused' ? (
        <Button
          type="button"
          size="sm"
          loading={action === 'resume'}
          onClick={() => void callEndpoint('resume', 'Generation resumed')}
        >
          Resume
        </Button>
      ) : null}

      {(jobStatus === 'running' || jobStatus === 'paused') && (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          loading={action === 'stop'}
          onClick={() => void handleStop()}
        >
          Stop Permanently
        </Button>
      )}
    </div>
  )
}
