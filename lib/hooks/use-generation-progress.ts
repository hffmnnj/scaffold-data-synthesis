'use client'

import { useEffect, useRef, useState } from 'react'

import type { GenerationProgress } from '@/lib/types/generation'

interface GenerationProgressState {
  progress: GenerationProgress | null
  isConnected: boolean
  error: string | null
}

const MAX_RECONNECT_ATTEMPTS = 5

export function useGenerationProgress(
  datasetId: string | null,
): GenerationProgressState {
  const [progress, setProgress] = useState<GenerationProgress | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const attemptsRef = useRef(0)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    if (!datasetId) {
      setProgress(null)
      setIsConnected(false)
      setError(null)
      attemptsRef.current = 0
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
      return
    }

    let eventSource: EventSource | null = null
    let closed = false

    const connect = () => {
      if (closed) {
        return
      }

      eventSource = new EventSource(`/api/generate/${datasetId}/progress`)

      eventSource.onopen = () => {
        setIsConnected(true)
        setError(null)
      }

      eventSource.onmessage = (event: MessageEvent<string>) => {
        try {
          const payload = JSON.parse(event.data) as GenerationProgress
          setProgress(payload)
          setError(null)
          attemptsRef.current = 0
        } catch {
          setError('Received malformed progress event')
        }
      }

      eventSource.onerror = () => {
        setIsConnected(false)
        eventSource?.close()

        if (attemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
          setError('Lost connection to progress stream')
          return
        }

        attemptsRef.current += 1
        const delay = Math.min(3000, attemptsRef.current * 500)

        timeoutRef.current = window.setTimeout(() => {
          connect()
        }, delay)
      }
    }

    connect()

    return () => {
      closed = true
      setIsConnected(false)
      eventSource?.close()
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [datasetId])

  return {
    progress,
    isConnected,
    error,
  }
}
