import { NextRequest, NextResponse } from 'next/server'
import { google } from 'googleapis'
import { upsertSession } from '@/lib/db'
import { cookies } from 'next/headers'

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI,
)

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')

  if (!code) {
    return NextResponse.redirect(
      new URL('/?error=ga4_auth_failed', request.url),
    )
  }

  try {
    const { tokens } = await oauth2Client.getToken(code)
    const cookieStore = await cookies()
    let sessionId = cookieStore.get('session_id')?.value

    if (!sessionId) {
      sessionId = crypto.randomUUID()
    }

    await upsertSession(sessionId, {
      ga4Token: JSON.stringify(tokens),
    })

    const response = NextResponse.redirect(
      new URL('/dashboard', request.url),
    )
    response.cookies.set('session_id', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    })
    return response
  } catch {
    return NextResponse.redirect(
      new URL('/?error=ga4_token_exchange_failed', request.url),
    )
  }
}
