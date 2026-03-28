'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AttributionResult } from '@/lib/attribution-models'

interface AttributionChartProps {
  results: Record<string, AttributionResult>
}

const CHANNEL_COLORS: Record<string, string> = {
  'google-ads': '#4285F4',
  email: '#34A853',
  organic: '#FBBC05',
  direct: '#EA4335',
  social: '#9C27B0',
  paid: '#FF9800',
}

const MODEL_LABELS: Record<string, string> = {
  lastTouch: 'Last Touch',
  firstTouch: 'First Touch',
  linear: 'Linear',
  timeDecay: 'Time Decay',
}

const MODEL_COLORS: string[] = ['#4285F4', '#34A853', '#FBBC05', '#EA4335']

function getChannelColor(channel: string): string {
  return CHANNEL_COLORS[channel] ?? '#607D8B'
}

export default function AttributionChart({ results }: AttributionChartProps) {
  const allChannels = Array.from(
    new Set(
      Object.values(results).flatMap((r) => Object.keys(r.channelCredits)),
    ),
  )

  const modelKeys = Object.keys(results)

  // One row per channel; one value per model
  const chartData = allChannels.map((channel) => {
    const entry: Record<string, string | number> = {
      channel: channel
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()),
    }
    modelKeys.forEach((modelKey) => {
      entry[modelKey] = Math.round(
        (results[modelKey].channelCredits[channel] ?? 0) * 100,
      )
    })
    return entry
  })

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-1 text-lg font-semibold text-gray-800">
        Attribution Model Comparison
      </h2>
      <p className="mb-6 text-sm text-gray-500">
        Percentage of revenue credit assigned to each channel per model
      </p>

      <ResponsiveContainer width="100%" height={340}>
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="channel" tick={{ fontSize: 12 }} />
          <YAxis
            tick={{ fontSize: 12 }}
            tickFormatter={(v: number) => `${v}%`}
            domain={[0, 100]}
          />
          <Tooltip
            formatter={(value, name) => [
              `${value}%`,
              MODEL_LABELS[String(name)] ?? String(name),
            ]}
          />
          <Legend
            formatter={(value: string) => MODEL_LABELS[value] ?? value}
          />
          {modelKeys.map((modelKey, mi) => (
            <Bar
              key={modelKey}
              dataKey={modelKey}
              name={modelKey}
              fill={MODEL_COLORS[mi % MODEL_COLORS.length]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>

      {/* Side-by-side model cards */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {modelKeys.map((modelKey) => {
          const result = results[modelKey]
          const sorted = Object.entries(result.channelCredits).sort(
            ([, a], [, b]) => b - a,
          )
          return (
            <div
              key={modelKey}
              className="rounded-lg border border-gray-100 bg-gray-50 p-4"
            >
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                {result.model}
              </h3>
              <div className="space-y-2">
                {sorted.map(([channel, pct]) => (
                  <div key={channel} className="flex items-center gap-2">
                    <div
                      className="h-2.5 rounded-full shrink-0"
                      style={{
                        width: `${Math.round(pct * 100)}%`,
                        backgroundColor: getChannelColor(channel),
                        minWidth: 4,
                        maxWidth: '100%',
                      }}
                    />
                    <span className="text-xs text-gray-600 whitespace-nowrap">
                      {channel.replace(/-/g, ' ')}{' '}
                      <span className="font-medium">
                        {Math.round(pct * 100)}%
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
