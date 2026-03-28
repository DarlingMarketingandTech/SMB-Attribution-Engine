import { NextRequest, NextResponse } from 'next/server'
import Papa from 'papaparse'
import type { Touchpoint } from '@/lib/attribution-models'

interface GoogleAdsRow {
  Campaign?: string
  Date?: string
  Conversions?: string
  'Conversion value'?: string
  'Click ID'?: string
}

interface MetaAdsRow {
  'Campaign name'?: string
  'Ad Set Name'?: string
  'Reporting starts'?: string
  Purchases?: string
  'Purchase conversion value'?: string
  'Unique clicks'?: string
}

function parseGoogleAdsCSV(text: string): Touchpoint[] {
  const result = Papa.parse<GoogleAdsRow>(text, {
    header: true,
    skipEmptyLines: true,
  })
  return result.data
    .filter((row) => row.Date)
    .map((row) => ({
      channel: 'google-ads',
      timestamp: new Date(row.Date ?? ''),
      sessionId: row['Click ID'] ?? crypto.randomUUID(),
      converted: parseFloat(row.Conversions ?? '0') > 0,
      revenue: parseFloat(row['Conversion value'] ?? '0'),
    }))
}

function parseMetaAdsCSV(text: string): Touchpoint[] {
  const result = Papa.parse<MetaAdsRow>(text, {
    header: true,
    skipEmptyLines: true,
  })
  return result.data
    .filter((row) => row['Reporting starts'])
    .map((row) => ({
      channel: 'social',
      timestamp: new Date(row['Reporting starts'] ?? ''),
      sessionId: crypto.randomUUID(),
      converted: parseFloat(row.Purchases ?? '0') > 0,
      revenue: parseFloat(row['Purchase conversion value'] ?? '0'),
    }))
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const platform = formData.get('platform') as string | null

    if (!file || !platform) {
      return NextResponse.json(
        { error: 'file and platform are required' },
        { status: 400 },
      )
    }

    const text = await file.text()
    let touchpoints: Touchpoint[] = []

    if (platform === 'google-ads') {
      touchpoints = parseGoogleAdsCSV(text)
    } else if (platform === 'meta') {
      touchpoints = parseMetaAdsCSV(text)
    } else {
      return NextResponse.json(
        { error: 'Unknown platform. Use google-ads or meta.' },
        { status: 400 },
      )
    }

    return NextResponse.json({ touchpoints })
  } catch (err) {
    console.error('CSV parse error:', err)
    return NextResponse.json({ error: 'Failed to parse CSV' }, { status: 500 })
  }
}
