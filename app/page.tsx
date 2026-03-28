'use client'

import { useState } from 'react'
import CSVUpload from '@/components/CSVUpload'
import GA4Connect from '@/components/GA4Connect'
import AttributionChart from '@/components/AttributionChart'
import InsightPanel from '@/components/InsightPanel'
import { compareModels } from '@/lib/attribution-models'
import type { Touchpoint, AttributionResult } from '@/lib/attribution-models'

// Demo dataset: realistic multi-channel customer journeys
const DEMO_JOURNEYS: Touchpoint[][] = [
  [
    { channel: 'social', timestamp: new Date('2024-01-01'), sessionId: 's1', converted: false, revenue: 0 },
    { channel: 'email', timestamp: new Date('2024-01-03'), sessionId: 's1', converted: false, revenue: 0 },
    { channel: 'google-ads', timestamp: new Date('2024-01-05'), sessionId: 's1', converted: true, revenue: 500 },
  ],
  [
    { channel: 'organic', timestamp: new Date('2024-01-02'), sessionId: 's2', converted: false, revenue: 0 },
    { channel: 'direct', timestamp: new Date('2024-01-06'), sessionId: 's2', converted: true, revenue: 300 },
  ],
  [
    { channel: 'google-ads', timestamp: new Date('2024-01-01'), sessionId: 's3', converted: false, revenue: 0 },
    { channel: 'social', timestamp: new Date('2024-01-02'), sessionId: 's3', converted: false, revenue: 0 },
    { channel: 'email', timestamp: new Date('2024-01-03'), sessionId: 's3', converted: false, revenue: 0 },
    { channel: 'direct', timestamp: new Date('2024-01-07'), sessionId: 's3', converted: true, revenue: 800 },
  ],
  [
    { channel: 'email', timestamp: new Date('2024-01-04'), sessionId: 's4', converted: true, revenue: 250 },
  ],
  [
    { channel: 'social', timestamp: new Date('2024-01-01'), sessionId: 's5', converted: false, revenue: 0 },
    { channel: 'organic', timestamp: new Date('2024-01-04'), sessionId: 's5', converted: false, revenue: 0 },
    { channel: 'google-ads', timestamp: new Date('2024-01-08'), sessionId: 's5', converted: true, revenue: 600 },
  ],
]

export default function Home() {
  const [touchpoints, setTouchpoints] = useState<Touchpoint[]>([])
  const [results, setResults] = useState<Record<string, AttributionResult> | null>(null)
  const [loading, setLoading] = useState(false)
  const [usingDemo, setUsingDemo] = useState(false)

  const handleTouchpoints = (newPoints: Touchpoint[]) => {
    setTouchpoints((prev) => [...prev, ...newPoints])
    setResults(null)
    setUsingDemo(false)
  }

  const handleRunAnalysis = () => {
    if (touchpoints.length === 0) return
    setLoading(true)
    // Group flat touchpoints by sessionId into journeys
    const journeyMap = new Map<string, Touchpoint[]>()
    touchpoints.forEach((t) => {
      const existing = journeyMap.get(t.sessionId) ?? []
      existing.push(t)
      journeyMap.set(t.sessionId, existing)
    })
    const journeys = Array.from(journeyMap.values()).map((j) =>
      j.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime()),
    )
    setResults(compareModels(journeys))
    setLoading(false)
  }

  const handleDemoData = () => {
    setTouchpoints(DEMO_JOURNEYS.flat())
    setResults(compareModels(DEMO_JOURNEYS))
    setUsingDemo(true)
  }

  const hasData = touchpoints.length > 0

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              SMB Attribution Engine
            </h1>
            <p className="text-sm text-gray-500">
              Which of your marketing channels actually drives revenue?
            </p>
          </div>
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
            Free Analysis
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {/* Hero */}
        {!results && (
          <div className="mb-10 text-center">
            <h2 className="mb-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Find out which marketing is{' '}
              <span className="text-blue-600">actually working</span>
            </h2>
            <p className="mx-auto mb-6 max-w-2xl text-lg text-gray-600">
              Connect GA4 or upload ad-platform CSVs. We&apos;ll run 4
              attribution models and show you side-by-side where to increase
              spend and where to cut.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
              {['Last-Touch', 'First-Touch', 'Linear', 'Time-Decay'].map(
                (m) => (
                  <span key={m} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    {m}
                  </span>
                ),
              )}
            </div>
          </div>
        )}

        {/* Data sources */}
        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          <GA4Connect />
          <CSVUpload onTouchpoints={handleTouchpoints} />
        </div>

        {/* Status / run button */}
        {hasData && !results && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-blue-900">
                {touchpoints.length} touchpoints loaded
              </p>
              <p className="text-xs text-blue-600">
                Ready to run attribution analysis
              </p>
            </div>
            <button
              onClick={handleRunAnalysis}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-blue-300"
            >
              {loading ? 'Running…' : 'Run Attribution Analysis'}
            </button>
          </div>
        )}

        {/* Try demo */}
        {!hasData && !results && (
          <div className="mb-6 flex justify-center">
            <button
              onClick={handleDemoData}
              className="text-sm text-blue-600 underline hover:text-blue-800"
            >
              Try with demo data →
            </button>
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="space-y-6">
            {usingDemo && (
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
                Showing demo data (5 sample customer journeys). Upload your own
                data above to see real results.
              </div>
            )}
            <AttributionChart results={results} />
            <InsightPanel results={results} />

            {/* CTA */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-8 text-center">
              <h3 className="mb-2 text-xl font-bold text-gray-900">
                Want a full attribution setup for your business?
              </h3>
              <p className="mb-5 text-gray-600">
                Our team configures end-to-end attribution tracking, connects
                all your ad platforms, and delivers a monthly reporting
                dashboard.
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-sm">
                {[
                  { title: 'Attribution Setup', price: 'Starting at $3,500' },
                  { title: 'Full Conductor', price: 'From $8,000+' },
                  { title: 'Reporting Retainer', price: 'Monthly cadence' },
                ].map(({ title, price }) => (
                  <div
                    key={title}
                    className="rounded-lg bg-white px-5 py-3 shadow-sm"
                  >
                    <div className="font-bold text-gray-900">{title}</div>
                    <div className="text-blue-600">{price}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-gray-200 bg-white px-6 py-4 text-center text-xs text-gray-400">
        SMB Attribution Engine · Built by Darling Marketing &amp; Tech · Free
        for small businesses
      </footer>
    </div>
  )
}
