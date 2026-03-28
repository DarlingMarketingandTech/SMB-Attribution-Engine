import { NextRequest, NextResponse } from 'next/server'
import { getSession, upsertSession, initDb } from '@/lib/db'
import { cookies } from 'next/headers'

export async function GET() {
  try {
    await initDb()
    const cookieStore = await cookies()
    const sessionId = cookieStore.get('session_id')?.value

    if (!sessionId) {
      return NextResponse.json({ session: null })
    }

    const session = await getSession(sessionId)
    return NextResponse.json({
      session: session
        ? {
            id: session.id,
            hasGa4Token: !!session.ga4_token,
            touchpoints: session.touchpoints,
          }
        : null,
    })
  } catch (err) {
    console.error('Session GET error:', err)
    return NextResponse.json({ error: 'Failed to get session' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await initDb()
    const body = await request.json()
    const cookieStore = await cookies()
    let sessionId = cookieStore.get('session_id')?.value

    if (!sessionId) {
      sessionId = crypto.randomUUID()
    }

    await upsertSession(sessionId, {
      touchpoints: body.touchpoints,
    })

    const response = NextResponse.json({ sessionId })
    response.cookies.set('session_id', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return response
  } catch (err) {
    console.error('Session POST error:', err)
    return NextResponse.json(
      { error: 'Failed to save session' },
      { status: 500 },
    )
  }
}
