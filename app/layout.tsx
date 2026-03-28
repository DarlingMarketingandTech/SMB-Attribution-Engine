import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'SMB Attribution Engine — Which marketing actually drives revenue?',
  description:
    'Free multi-touch attribution analysis for small businesses. Compare last-touch, first-touch, linear, and time-decay models side by side.',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-gray-50 text-gray-900 flex flex-col font-sans">
        {children}
      </body>
    </html>
  )
}
