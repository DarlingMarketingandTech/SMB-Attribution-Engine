import { NextRequest, NextResponse } from 'next/server'
import { compareModels } from '@/lib/attribution-models'
import type { Touchpoint } from '@/lib/attribution-models'

/**
 * POST /api/attribution
 * Body: { journeys: Touchpoint[][] }
 * Returns: { results: Record<string, AttributionResult> }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const rawJourneys: Array<Array<Record<string, unknown>>> =
      body.journeys ?? []

    // Deserialize timestamps from JSON strings
    const journeys: Touchpoint[][] = rawJourneys.map((journey) =>
      journey.map((t) => ({
        channel: String(t.channel),
        timestamp: new Date(t.timestamp as string),
        sessionId: String(t.sessionId),
        converted: Boolean(t.converted),
        revenue: t.revenue !== undefined ? Number(t.revenue) : undefined,
      })),
    )

    if (journeys.length === 0) {
      return NextResponse.json(
        { error: 'journeys array is required and must not be empty' },
        { status: 400 },
      )
    }

    const results = compareModels(journeys)
    return NextResponse.json({ results })
  } catch (err) {
    console.error('Attribution error:', err)
    return NextResponse.json(
      { error: 'Failed to run attribution models' },
      { status: 500 },
    )
  }
}
