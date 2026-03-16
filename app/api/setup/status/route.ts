import { NextResponse } from 'next/server'

import { getDashboardStats, getSetupStatus } from '@/lib/setup/first-launch'

export async function GET(): Promise<Response> {
  try {
    const [status, stats] = await Promise.all([
      getSetupStatus(),
      getDashboardStats(),
    ])

    return NextResponse.json({ ...status, stats })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to fetch setup status'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
