'use client'

import { useCallback, useState } from 'react'
import Papa from 'papaparse'
import type { Touchpoint } from '@/lib/attribution-models'

interface CSVUploadProps {
  onTouchpoints: (touchpoints: Touchpoint[]) => void
}

interface GoogleAdsRow {
  Campaign?: string
  Date?: string
  Conversions?: string
  'Conversion value'?: string
  'Click ID'?: string
}

interface MetaAdsRow {
  'Campaign name'?: string
  'Reporting starts'?: string
  Purchases?: string
  'Purchase conversion value'?: string
}

const CHANNEL_COLORS: Record<string, string> = {
  'google-ads': 'bg-blue-100 text-blue-800',
  meta: 'bg-indigo-100 text-indigo-800',
  social: 'bg-purple-100 text-purple-800',
}

export default function CSVUpload({ onTouchpoints }: CSVUploadProps) {
  const [platform, setPlatform] = useState<'google-ads' | 'meta'>('google-ads')
  const [status, setStatus] = useState<string>('')
  const [isDragging, setIsDragging] = useState(false)

  const processFile = useCallback(
    (file: File) => {
      setStatus('Parsing…')
      const reader = new FileReader()
      reader.onload = (e) => {
        const text = e.target?.result as string
        if (platform === 'google-ads') {
          const result = Papa.parse<GoogleAdsRow>(text, {
            header: true,
            skipEmptyLines: true,
          })
          const touchpoints: Touchpoint[] = result.data
            .filter((row) => row.Date)
            .map((row) => ({
              channel: 'google-ads',
              timestamp: new Date(row.Date ?? ''),
              sessionId: row['Click ID'] ?? crypto.randomUUID(),
              converted: parseFloat(row.Conversions ?? '0') > 0,
              revenue: parseFloat(row['Conversion value'] ?? '0'),
            }))
          onTouchpoints(touchpoints)
          setStatus(`✓ Loaded ${touchpoints.length} Google Ads rows`)
        } else {
          const result = Papa.parse<MetaAdsRow>(text, {
            header: true,
            skipEmptyLines: true,
          })
          const touchpoints: Touchpoint[] = result.data
            .filter((row) => row['Reporting starts'])
            .map((row) => ({
              channel: 'social',
              timestamp: new Date(row['Reporting starts'] ?? ''),
              sessionId: crypto.randomUUID(),
              converted: parseFloat(row.Purchases ?? '0') > 0,
              revenue: parseFloat(row['Purchase conversion value'] ?? '0'),
            }))
          onTouchpoints(touchpoints)
          setStatus(`✓ Loaded ${touchpoints.length} Meta Ads rows`)
        }
      }
      reader.readAsText(file)
    },
    [platform, onTouchpoints],
  )

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-gray-800">
        Import Ad Platform Data
      </h2>

      <div className="mb-4 flex gap-2">
        {(['google-ads', 'meta'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPlatform(p)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              platform === p
                ? CHANNEL_COLORS[p]
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {p === 'google-ads' ? 'Google Ads' : 'Meta Ads'}
          </button>
        ))}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors ${
          isDragging
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 bg-gray-50 hover:border-gray-400'
        }`}
      >
        <svg
          className="mb-2 h-8 w-8 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>
        <p className="mb-1 text-sm text-gray-600">
          Drop your CSV here or{' '}
          <label className="cursor-pointer text-blue-600 underline">
            browse
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </p>
        <p className="text-xs text-gray-400">
          {platform === 'google-ads'
            ? 'Exported from Google Ads → Reports → Campaigns (include Date, Conversions, Conversion value columns)'
            : 'Exported from Meta Ads Manager (include Reporting starts, Purchases, Purchase conversion value columns)'}
        </p>
      </div>

      {status && (
        <p className="mt-3 text-sm font-medium text-green-700">{status}</p>
      )}
    </div>
  )
}
