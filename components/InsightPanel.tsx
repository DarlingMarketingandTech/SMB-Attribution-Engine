'use client'

import type { AttributionResult } from '@/lib/attribution-models'

interface InsightPanelProps {
  results: Record<string, AttributionResult>
}

const CHANNEL_DISPLAY: Record<string, string> = {
  'google-ads': 'Google Ads',
  email: 'Email',
  organic: 'Organic Search',
  direct: 'Direct',
  social: 'Social / Meta',
  paid: 'Paid Media',
}

function displayChannel(channel: string): string {
  return (
    CHANNEL_DISPLAY[channel] ??
    channel.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

interface ChannelScore {
  channel: string
  avgCredit: number
  maxCredit: number
  minCredit: number
  variance: number
}

export default function InsightPanel({ results }: InsightPanelProps) {
  const modelKeys = Object.keys(results)
  if (modelKeys.length === 0) return null

  // Collect all unique channels
  const allChannels = Array.from(
    new Set(
      Object.values(results).flatMap((r) => Object.keys(r.channelCredits)),
    ),
  )

  // Compute per-channel statistics across models
  const channelScores: ChannelScore[] = allChannels.map((channel) => {
    const credits = modelKeys.map(
      (m) => (results[m].channelCredits[channel] ?? 0) * 100,
    )
    const avg = credits.reduce((a, b) => a + b, 0) / credits.length
    const max = Math.max(...credits)
    const min = Math.min(...credits)
    const variance =
      credits.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / credits.length
    return { channel, avgCredit: avg, maxCredit: max, minCredit: min, variance }
  })

  const sorted = [...channelScores].sort((a, b) => b.avgCredit - a.avgCredit)
  const topChannel = sorted[0]
  const bottomChannel = sorted[sorted.length - 1]
  const controversialChannel = [...channelScores].sort(
    (a, b) => b.variance - a.variance,
  )[0]

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-5 text-lg font-semibold text-gray-800">
        Spend Recommendations
      </h2>

      <div className="grid gap-4 sm:grid-cols-3">
        {/* Increase */}
        <div className="rounded-lg border border-green-100 bg-green-50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-200 text-sm">
              ↑
            </span>
            <span className="text-sm font-semibold text-green-800">
              Increase Spend
            </span>
          </div>
          <p className="text-2xl font-bold text-green-900">
            {displayChannel(topChannel.channel)}
          </p>
          <p className="mt-1 text-sm text-green-700">
            Consistently receives{' '}
            <span className="font-medium">
              {Math.round(topChannel.avgCredit)}%
            </span>{' '}
            avg. credit across all models.
          </p>
        </div>

        {/* Cut */}
        <div className="rounded-lg border border-red-100 bg-red-50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-200 text-sm">
              ↓
            </span>
            <span className="text-sm font-semibold text-red-800">
              Cut or Pause
            </span>
          </div>
          <p className="text-2xl font-bold text-red-900">
            {displayChannel(bottomChannel.channel)}
          </p>
          <p className="mt-1 text-sm text-red-700">
            Only receives{' '}
            <span className="font-medium">
              {Math.round(bottomChannel.avgCredit)}%
            </span>{' '}
            avg. credit — lowest performer.
          </p>
        </div>

        {/* Investigate */}
        <div className="rounded-lg border border-yellow-100 bg-yellow-50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-yellow-200 text-sm">
              ?
            </span>
            <span className="text-sm font-semibold text-yellow-800">
              Investigate
            </span>
          </div>
          <p className="text-2xl font-bold text-yellow-900">
            {displayChannel(controversialChannel.channel)}
          </p>
          <p className="mt-1 text-sm text-yellow-700">
            Credit varies from{' '}
            <span className="font-medium">
              {Math.round(controversialChannel.minCredit)}%
            </span>{' '}
            to{' '}
            <span className="font-medium">
              {Math.round(controversialChannel.maxCredit)}%
            </span>{' '}
            depending on model — attribution is unclear.
          </p>
        </div>
      </div>

      {/* Model-specific insights */}
      <div className="mt-6">
        <h3 className="mb-3 text-sm font-semibold text-gray-600 uppercase tracking-wide">
          Key Insight Per Model
        </h3>
        <div className="space-y-2">
          {modelKeys.map((modelKey) => {
            const result = results[modelKey]
            const topEntry = Object.entries(result.channelCredits).sort(
              ([, a], [, b]) => b - a,
            )[0]
            if (!topEntry) return null
            const [channel, pct] = topEntry
            return (
              <div
                key={modelKey}
                className="flex items-start gap-3 rounded-lg bg-gray-50 p-3"
              >
                <span className="mt-0.5 text-xs font-medium text-gray-500 uppercase tracking-wide w-24 shrink-0">
                  {result.model}
                </span>
                <span className="text-sm text-gray-700">
                  {displayChannel(channel)} gets{' '}
                  <span className="font-semibold">
                    {Math.round(pct * 100)}%
                  </span>{' '}
                  of the credit
                  {result.insights[0]
                    ? ` — ${result.insights[0].split('.')[1]?.trim() ?? ''}`
                    : ''}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
