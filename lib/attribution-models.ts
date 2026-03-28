export interface Touchpoint {
  channel: string // 'google-ads' | 'email' | 'organic' | 'direct' | 'social'
  timestamp: Date
  sessionId: string
  converted: boolean
  revenue?: number
}

export interface AttributionResult {
  model: string
  channelCredits: Record<string, number> // channel → revenue credit %
  insights: string[]
}

// Last-touch: 100% credit to final touchpoint before conversion
export function lastTouch(touchpoints: Touchpoint[]): AttributionResult {
  const credits: Record<string, number> = {}
  const conversions = touchpoints.filter((t) => t.converted)
  conversions.forEach((t) => {
    credits[t.channel] = (credits[t.channel] || 0) + (t.revenue || 1)
  })
  return {
    model: 'Last Touch',
    channelCredits: normalize(credits),
    insights: generateInsights('Last Touch', credits),
  }
}

// First-touch: 100% credit to the very first touchpoint in the journey
export function firstTouch(journeys: Touchpoint[][]): AttributionResult {
  const credits: Record<string, number> = {}
  journeys
    .filter((j) => j.some((t) => t.converted))
    .forEach((journey) => {
      const revenue = journey.find((t) => t.converted)?.revenue || 1
      const first = journey.reduce((a, b) =>
        a.timestamp <= b.timestamp ? a : b,
      )
      credits[first.channel] = (credits[first.channel] || 0) + revenue
    })
  return {
    model: 'First Touch',
    channelCredits: normalize(credits),
    insights: generateInsights('First Touch', credits),
  }
}

// Linear: equal credit split across all touchpoints in journey
export function linear(journeys: Touchpoint[][]): AttributionResult {
  const credits: Record<string, number> = {}
  journeys
    .filter((j) => j.some((t) => t.converted))
    .forEach((journey) => {
      const revenue = journey.find((t) => t.converted)?.revenue || 1
      const share = revenue / journey.length
      journey.forEach((t) => {
        credits[t.channel] = (credits[t.channel] || 0) + share
      })
    })
  return {
    model: 'Linear',
    channelCredits: normalize(credits),
    insights: generateInsights('Linear', credits),
  }
}

// Time-decay: recent touchpoints get more credit (half-life: 7 days)
export function timeDecay(journeys: Touchpoint[][]): AttributionResult {
  const credits: Record<string, number> = {}
  journeys
    .filter((j) => j.some((t) => t.converted))
    .forEach((journey) => {
      const conversion = journey.find((t) => t.converted)!
      const revenue = conversion.revenue || 1
      const decays = journey.map((t) => {
        const daysDiff =
          (conversion.timestamp.getTime() - t.timestamp.getTime()) / 86400000
        return Math.pow(0.5, daysDiff / 7) // 7-day half life
      })
      const totalDecay = decays.reduce((a, b) => a + b, 0)
      journey.forEach((t, i) => {
        const share = (decays[i] / totalDecay) * revenue
        credits[t.channel] = (credits[t.channel] || 0) + share
      })
    })
  return {
    model: 'Time Decay',
    channelCredits: normalize(credits),
    insights: generateInsights('Time Decay', credits),
  }
}

function normalize(credits: Record<string, number>): Record<string, number> {
  const total = Object.values(credits).reduce((a, b) => a + b, 0)
  if (total === 0) return credits
  return Object.fromEntries(
    Object.entries(credits).map(([k, v]) => [
      k,
      Math.round((v / total) * 100) / 100,
    ]),
  )
}

function generateInsights(
  model: string,
  credits: Record<string, number>,
): string[] {
  const sorted = Object.entries(credits).sort(([, a], [, b]) => b - a)
  const insights: string[] = []
  if (sorted.length === 0) return insights

  const [topChannel, topCredit] = sorted[0]
  insights.push(
    `Under ${model}, ${topChannel} receives the most credit (${Math.round(topCredit * 100)}%).`,
  )

  if (sorted.length > 1) {
    const [bottomChannel, bottomCredit] = sorted[sorted.length - 1]
    insights.push(
      `${bottomChannel} receives the least credit (${Math.round(bottomCredit * 100)}%) — consider reallocating budget.`,
    )
  }

  return insights
}

// Compare all four models and return spend recommendations
export function compareModels(
  journeys: Touchpoint[][],
): Record<string, AttributionResult> {
  const flat = journeys.flat()
  return {
    lastTouch: lastTouch(flat),
    firstTouch: firstTouch(journeys),
    linear: linear(journeys),
    timeDecay: timeDecay(journeys),
  }
}
