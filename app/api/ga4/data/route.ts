import { NextRequest, NextResponse } from 'next/server'
import { google } from 'googleapis'
import { getSession } from '@/lib/db'
import { cookies } from 'next/headers'
import type { Touchpoint } from '@/lib/attribution-models'

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI,
)

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const sessionId = cookieStore.get('session_id')?.value

  if (!sessionId) {
    return NextResponse.json({ error: 'No session' }, { status: 401 })
  }

  const session = await getSession(sessionId)
  if (!session?.ga4_token) {
    return NextResponse.json({ error: 'Not authenticated with GA4' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const propertyId = searchParams.get('propertyId')
  if (!propertyId) {
    return NextResponse.json({ error: 'propertyId is required' }, { status: 400 })
  }

  try {
    const tokenData = JSON.parse(session.ga4_token)
    oauth2Client.setCredentials(tokenData)

    const analyticsData = google.analyticsdata({
      version: 'v1beta',
      auth: oauth2Client,
    })

    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - 90)

    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId}`,
      requestBody: {
        dateRanges: [
          {
            startDate: startDate.toISOString().slice(0, 10),
            endDate: endDate.toISOString().slice(0, 10),
          },
        ],
        dimensions: [
          { name: 'sessionDefaultChannelGroup' },
          { name: 'sessionId' },
          { name: 'dateHour' },
        ],
        metrics: [
          { name: 'sessions' },
          { name: 'conversions' },
          { name: 'totalRevenue' },
        ],
      },
    })

    const rows = response.data.rows ?? []
    const touchpoints: Touchpoint[] = rows.map((row) => {
      const channel = (
        row.dimensionValues?.[0]?.value ?? 'direct'
      ).toLowerCase().replace(/\s+/g, '-')
      const sessionId = row.dimensionValues?.[1]?.value ?? ''
      const dateHour = row.dimensionValues?.[2]?.value ?? '2024010100'
      const timestamp = new Date(
        `${dateHour.slice(0, 4)}-${dateHour.slice(4, 6)}-${dateHour.slice(6, 8)}T${dateHour.slice(8, 10)}:00:00`,
      )
      const converted =
        parseFloat(row.metricValues?.[1]?.value ?? '0') > 0
      const revenue = parseFloat(row.metricValues?.[2]?.value ?? '0')

      return { channel, timestamp, sessionId, converted, revenue }
    })

    return NextResponse.json({ touchpoints })
  } catch (err) {
    console.error('GA4 data fetch error:', err)
    return NextResponse.json({ error: 'Failed to fetch GA4 data' }, { status: 500 })
  }
}
